/* Le stock demande la mise à jour database/campus-stock.sql. Tant qu'elle n'est pas passée en base,
   le site garde son ancien comportement (une annonce = une unité) au lieu d'afficher une erreur. */
const missing=error=>/\b(?:stock|quantity)\b/i.test(error?.message||'')&&/does not exist|could not find|schema cache/i.test(error.message);
export async function withStock(run){
 const result=await run(true);
 return missing(result.error)?run(false):result;
}
