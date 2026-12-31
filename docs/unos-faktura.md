# Unos dijelova iz fakture, PDF-a i Excela

Dio ekrana „Novi dio (AI)“. Opći opis je u [ai-unos.md](ai-unos.md).

## Faktura ili PDF

1. Prekrijte lične i bankovne podatke. Sadržaj se šalje preko OpenRoutera na AI obradu.
2. Priložite do četiri fotografije ili jedan PDF do 4 MB. Čita se do 30 stavki odjednom, pa duže fakture podijelite.
3. Svaka stavka postaje zaseban nacrt. Količina se upisuje u zalihu s oznakom „Provjerite“, a nabavna cijena se prikazuje uz polje prodajne cijene.
4. Fotografija fakture stoji uz svaki nacrt radi provjere. Nikad ne ide na artikal i briše se sa zadnjim nacrtom. PDF se ne čuva.

Ako dokument nije pročitan do kraja, svaki nacrt to prikaže. Stavke s fakture se ne čitaju ponovo pojedinačno, ali se za svaku mogu ponovo tražiti slike i podaci. PDF se čita preko `mistral-ocr`, koji OpenRouter posebno naplaćuje.

## Excel redovi

Otvorite „Više dijelova iz Excela“ i zalijepite do 30 redova bez zaglavlja. Kolone razdvojite tabulatorom ili znakom `;`:

`SKU; naziv; marka; model; kataloški broj; količina; nabavna cijena`

SKU i naziv su obavezni. Početne nule ostaju. Ako ima mnogo stavki, dio pretraga možda neće stići na red. Na tim nacrtima kliknite **Traži slike i podatke**.
