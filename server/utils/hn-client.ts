import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { H3Event } from "h3";
import { SCENARIO_COOKIE, resolveScenario } from "./fixture-scenario";
import { createHnError } from "./hn-error";

const UPSTREAM_TIMEOUT_MS = 10_000; // NFR-005

/** `news/1`, `item/123`, `user/abc` 형태만 허용합니다. fixture 파일 경로 조작을 막습니다. */
const HN_PATH = /^[a-z]+\/[A-Za-z0-9_-]+$/;

/**
 * HNPWA 응답 본문을 검증 전 상태(unknown)로 반환합니다.
 * 존재하지 않는 리소스는 HNPWA와 같이 null을 반환합니다. 형식 검증은 호출하는 쪽이 담당합니다.
 */
export async function fetchHn(event: H3Event, hnPath: string): Promise<unknown> {
  if (!HN_PATH.test(hnPath)) throw createHnError("not_found");

  const config = useRuntimeConfig(event);
  if (config.hnMode === "fixture") {
    return readFixture(event, config.hnFixtureDir, config.hnSyntheticDir, hnPath);
  }

  try {
    // retry: 0 - ofetch는 GET 실패 시 기본으로 1회 재시도합니다. 그러면 타임아웃이 10초가 아니라 20초가 됩니다.
    // 재시도 여부는 클라이언트(TanStack Query)가 한 곳에서 결정합니다.
    return await $fetch<unknown>(`${config.hnApiBase}/${hnPath}.json`, {
      timeout: UPSTREAM_TIMEOUT_MS,
      retry: 0,
    });
  } catch (error) {
    throw createHnError(isTimeout(error) ? "timeout" : "upstream_error");
  }
}

async function readFixture(
  event: H3Event,
  dir: string,
  syntheticDir: string,
  hnPath: string,
): Promise<unknown> {
  const rule = resolveScenario(getCookie(event, SCENARIO_COOKIE), hnPath);
  if (rule?.delayMs) await new Promise((r) => setTimeout(r, rule.delayMs));

  switch (rule?.outcome) {
    case "status500":
      throw createHnError("upstream_error");
    case "timeout":
      throw createHnError("timeout");
    // HNPWA가 잘못된 경로에 실제로 반환하는 본문입니다 (spec 7.4절).
    case "invalid":
      return "Cannot read property 'apply' of undefined";
    case "empty":
      return [];
    case "null":
      return null;
  }

  const file = rule?.synthetic
    ? resolve(syntheticDir, `${rule.synthetic}.json`)
    : resolve(dir, `${hnPath}.json`);
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return null;
    throw error;
  }
}

function isTimeout(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const cause = error.cause;
  return error.name === "TimeoutError" || (cause instanceof Error && cause.name === "TimeoutError");
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
