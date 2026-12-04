<!-- 외부 아이콘 CDN(Font Awesome Pro) 대신 사용하는 inline SVG입니다 (NFR-006). 장식용이므로 보조기기에서 숨깁니다. -->
<template>
  <svg
    class="user-icon"
    viewBox="0 0 24 24"
    width="40"
    height="40"
    aria-hidden="true"
    focusable="false"
  >
    <circle
      cx="12"
      cy="8"
      r="4"
      fill="currentColor"
    />
    <path
      d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7"
      fill="currentColor"
    />
  </svg>
</template>

<style scoped>
.user-icon {
  flex: none;
  color: #35495e;
}
</style>
