export default defineEventHandler(async (event) => {
  return getCompany(await getContentStore(event), getRouterParam(event, 'slug') ?? '') ?? notFound('Company');
});
