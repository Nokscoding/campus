export const priceText=(value,currency='USD')=>Number(value).toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+(currency==='CDF'?'FC':currency==='USD'?'$':currency);
