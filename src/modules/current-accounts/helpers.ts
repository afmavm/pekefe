// Extracted pure helpers for Admin Current Accounts (Cari) module

export function sayiyiYaziyaCevir(sayi: number): string {
  const birler = ["", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
  const onlar = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];
  const binler = ["", "Bin", "Milyon", "Milyar", "Trilyon"];
  
  if (sayi === 0) return "Sıfır";
  
  let yazi = "";
  const tamKisim = Math.floor(sayi);
  const kurusKisim = Math.round((sayi - tamKisim) * 100);
  
  const cevirGrup = (grupSayi: number): string => {
    let grupYazi = "";
    const yuzlerBas = Math.floor(grupSayi / 100);
    const onlarBas = Math.floor((grupSayi % 100) / 10);
    const birlerBas = grupSayi % 10;
    
    if (yuzlerBas > 0) {
      if (yuzlerBas === 1) grupYazi += "Yüz";
      else grupYazi += birler[yuzlerBas] + "Yüz";
    }
    if (onlarBas > 0) {
      grupYazi += onlar[onlarBas];
    }
    if (birlerBas > 0) {
      grupYazi += birler[birlerBas];
    }
    return grupYazi;
  };
  
  let sayiStr = tamKisim.toString();
  while (sayiStr.length % 3 !== 0) {
    sayiStr = "0" + sayiStr;
  }
  
  const grupSayisi = sayiStr.length / 3;
  for (let i = 0; i < grupSayisi; i++) {
    const grupText = sayiStr.substr(i * 3, 3);
    const grupVal = parseInt(grupText, 10);
    if (grupVal === 0) continue;
    
    const grupAdi = binler[grupSayisi - 1 - i];
    let grupYazi = cevirGrup(grupVal);
    
    if (grupYazi === "Bir" && grupAdi === "Bin") {
      grupYazi = "";
    }
    
    yazi += grupYazi + grupAdi;
  }
  
  yazi = yazi + " Türk Lirası";
  
  if (kurusKisim > 0) {
    let kurusYazi = cevirGrup(kurusKisim);
    yazi += " " + kurusYazi + " Kuruş";
  }
  
  return yazi;
}

export function getReceiptNo(data: any): string {
  if (!data) return "";
  const dateObj = data.date ? new Date(data.date) : new Date();
  const year = dateObj.getFullYear();
  let suffix = "";
  if (data.transactionId) {
    const cleanId = data.transactionId.replace(/[^a-zA-Z0-9]/g, "");
    let num = 0;
    for (let i = 0; i < cleanId.length; i++) {
      num = (num * 31 + cleanId.charCodeAt(i)) % 100000;
    }
    suffix = String(num).padStart(5, "0");
  } else {
    const timestampStr = Date.now().toString();
    suffix = timestampStr.slice(-5);
  }
  return `MAK-${year}-${suffix}`;
}
