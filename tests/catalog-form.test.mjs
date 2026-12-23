import { test } from "node:test";
import assert from "node:assert/strict";
import { generateSlug, isCanonicalSlug, normalizeCategoryIds, validCategoryLookup, validProductBasics, requiredCategoryFields, categoryFormFromResponse } from "../lib/catalog-form.ts";
test("Turkish slugs and punctuation normalize consistently", () => {
  assert.equal(generateSlug("  ISI POMPASI & Yoğuşmalı Çözümler!  "), "isi-pompasi-yogusmali-cozumler");
  assert.equal(generateSlug("İstanbul, Şırnak/Ürün"), "istanbul-sirnak-urun");
  assert.equal(isCanonicalSlug(undefined), false);
  assert.equal(isCanonicalSlug("ısı-pompası"), false);
});
test("only real IDs can be selected; primary and duplicate extras excluded", () => {
  const categories=[{id:5,name:"Klima"},{id:6,name:"Kazan"}];
  assert.deepEqual(normalizeCategoryIds(5,[5,6,6],categories),[6]);
  assert.throws(()=>normalizeCategoryIds(1,[],categories));
  assert.throws(()=>normalizeCategoryIds(5,[99],categories));
  assert.equal(validCategoryLookup([{id:1,name:"" }]),false);
  assert.equal(validCategoryLookup([{id:5,name:"A"},{id:5,name:"B"}]),false);
  assert.equal(validCategoryLookup(categories),true);
  assert.equal(validProductBasics({name:"Klima",sku:"K",slug:"klima",basePrice:100,categoryId:5,additionalCategoryIds:[]},categories),true);
  assert.equal(validProductBasics({name:"Klima",sku:"K",slug:"klima",basePrice:100,categoryId:5,additionalCategoryIds:[]},[]),false);
});
test("category metadata is preserved and final submit validates all required fields", () => {
  const form=categoryFormFromResponse({id:5,name:"Isı Pompası",slug:"isi-pompasi",description:"A",metaTitle:"SEO",metaDescription:"Desc",metaKeywords:"ısı",canonicalUrl:"https://example.com/kategori/isi-pompasi",ogTitle:"Graph",ogDescription:"Graph description",ogImage:"https://example.com/image.png",twitterCardType:"summary"});
  assert.equal(form.slug,"isi-pompasi");
  assert.equal(form.metaTitle,"SEO");
  assert.equal(form.ogImage,"https://example.com/image.png");
  assert.equal(form.twitterCardType,"summary");
  assert.equal(requiredCategoryFields(form,true),true);
  assert.equal(requiredCategoryFields({...form,metaDescription:""},true),false);
  assert.equal(requiredCategoryFields({...form,slug:""},false),false);
});