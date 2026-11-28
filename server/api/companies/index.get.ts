export default defineEventHandler(async event => getCompanies(await getContentStore(event)));
