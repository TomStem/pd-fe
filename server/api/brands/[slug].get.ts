export default defineEventHandler(async (event) => {
  return getBrand(await getContentStore(event), getRouterParam(event, 'slug') ?? '') ?? notFound('Brand');
});
