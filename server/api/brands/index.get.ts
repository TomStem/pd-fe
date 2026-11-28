export default defineEventHandler(async event => getBrands(await getContentStore(event)));
