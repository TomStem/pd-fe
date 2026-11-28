export default defineNuxtPlugin(() => {
  trackTrailNavigation(useRouter());
});
