// Condition names people type in their own language, and the English words the registry knows. Italian has the longest
// list. The other languages have the six conditions the map suggests.

import type { Lang } from './strings.ts';

// In the order the map suggests them.
export const SUGGESTED = ['Migraine', 'Type 2 diabetes', 'Breast cancer', 'Asthma', 'Depression', 'Alzheimer disease'];

const SUGGESTED_IN: Record<Lang, string[]> = {
  en: SUGGESTED,
  it: ['Emicrania', 'Diabete di tipo 2', 'Tumore al seno', 'Asma', 'Depressione', 'Alzheimer'],
  fr: ['Migraine', 'Diabète de type 2', 'Cancer du sein', 'Asthme', 'Dépression', 'Maladie d’Alzheimer'],
  he: ['מיגרנה', 'סוכרת סוג 2', 'סרטן השד', 'אסתמה', 'דיכאון', 'אלצהיימר'],
  ar: ['الصداع النصفي', 'السكري من النوع 2', 'سرطان الثدي', 'الربو', 'الاكتئاب', 'مرض ألزهايمر'],
  zh: ['偏头痛', '2 型糖尿病', '乳腺癌', '哮喘', '抑郁症', '阿尔茨海默病'],
};

// English: Italian names, the usual one first.
const ITALIAN: Record<string, string[]> = {
  Migraine: ['Emicrania'], 'Chronic migraine': ['Emicrania cronica'], Headache: ['Cefalea', 'Mal di testa'],
  'Cluster headache': ['Cefalea a grappolo'],
  'Type 2 diabetes': ['Diabete di tipo 2', 'Diabete tipo 2'], 'Type 1 diabetes': ['Diabete di tipo 1', 'Diabete tipo 1'],
  Diabetes: ['Diabete'], 'Gestational diabetes': ['Diabete gestazionale'], Obesity: ['Obesità'],
  Cancer: ['Tumore', 'Cancro'], 'Breast cancer': ['Tumore al seno', 'Tumore della mammella', 'Cancro al seno', 'Carcinoma mammario'],
  'Lung cancer': ['Tumore al polmone', 'Tumore del polmone', 'Cancro ai polmoni'],
  'Colorectal cancer': ['Tumore del colon-retto', 'Tumore al colon', 'Cancro al colon'],
  'Prostate cancer': ['Tumore alla prostata', 'Tumore della prostata', 'Cancro alla prostata'],
  'Pancreatic cancer': ['Tumore al pancreas', 'Tumore del pancreas'], 'Ovarian cancer': ['Tumore alle ovaie', 'Tumore ovarico'],
  'Stomach cancer': ['Tumore allo stomaco', 'Tumore gastrico'], 'Liver cancer': ['Tumore al fegato', 'Epatocarcinoma'],
  'Bladder cancer': ['Tumore alla vescica'], 'Kidney cancer': ['Tumore al rene'], 'Thyroid cancer': ['Tumore alla tiroide'],
  'Brain tumor': ['Tumore al cervello', 'Tumore cerebrale'], Glioblastoma: ['Glioblastoma'], Melanoma: ['Melanoma'],
  Leukemia: ['Leucemia'], Lymphoma: ['Linfoma'], 'Multiple myeloma': ['Mieloma multiplo', 'Mieloma'],
  Asthma: ['Asma'], COPD: ['BPCO', 'Broncopneumopatia cronica ostruttiva'], 'Cystic fibrosis': ['Fibrosi cistica'],
  'Pulmonary fibrosis': ['Fibrosi polmonare'], Pneumonia: ['Polmonite'], 'Sleep apnea': ['Apnee notturne', 'Apnea del sonno'],
  Allergy: ['Allergia', 'Allergie'], 'Food allergy': ['Allergia alimentare'], 'Atopic dermatitis': ['Dermatite atopica'],
  Psoriasis: ['Psoriasi'], Acne: ['Acne'], Vitiligo: ['Vitiligine'], Alopecia: ['Alopecia'],
  Depression: ['Depressione'], Anxiety: ['Ansia'], 'Bipolar disorder': ['Disturbo bipolare'], Schizophrenia: ['Schizofrenia'],
  Autism: ['Autismo'], ADHD: ['Disturbo da deficit di attenzione'], Insomnia: ['Insonnia'],
  'Alzheimer disease': ['Alzheimer', 'Malattia di Alzheimer', 'Morbo di Alzheimer'], Dementia: ['Demenza'],
  'Parkinson disease': ['Parkinson', 'Malattia di Parkinson', 'Morbo di Parkinson'], Epilepsy: ['Epilessia'],
  'Multiple sclerosis': ['Sclerosi multipla'], 'Amyotrophic lateral sclerosis': ['Sclerosi laterale amiotrofica', 'SLA'],
  Stroke: ['Ictus'], Hypertension: ['Ipertensione', 'Pressione alta'], 'Heart failure': ['Scompenso cardiaco', 'Insufficienza cardiaca'],
  'Myocardial infarction': ['Infarto'], 'Atrial fibrillation': ['Fibrillazione atriale'], 'High cholesterol': ['Colesterolo alto', 'Ipercolesterolemia'],
  'Rheumatoid arthritis': ['Artrite reumatoide'], Osteoarthritis: ['Artrosi'], Osteoporosis: ['Osteoporosi'],
  Lupus: ['Lupus'], Fibromyalgia: ['Fibromialgia'], 'Low back pain': ['Mal di schiena', 'Lombalgia'], Gout: ['Gotta'],
  'Crohn disease': ['Crohn', 'Malattia di Crohn', 'Morbo di Crohn'], 'Ulcerative colitis': ['Colite ulcerosa'],
  'Irritable bowel syndrome': ['Colon irritabile', 'Sindrome dell’intestino irritabile'], 'Celiac disease': ['Celiachia'],
  Endometriosis: ['Endometriosi'], 'Polycystic ovary syndrome': ['Ovaio policistico', 'Sindrome dell’ovaio policistico'],
  Infertility: ['Infertilità'], Menopause: ['Menopausa'], Pregnancy: ['Gravidanza'],
  'Chronic kidney disease': ['Insufficienza renale cronica', 'Malattia renale cronica'], 'Hepatitis B': ['Epatite B'],
  'Hepatitis C': ['Epatite C'], HIV: ['HIV'], 'Fatty liver': ['Fegato grasso', 'Steatosi epatica'],
  Thalassemia: ['Talassemia'], Hemophilia: ['Emofilia'], Glaucoma: ['Glaucoma'], 'Macular degeneration': ['Maculopatia', 'Degenerazione maculare'],
  'Long COVID': ['Long COVID'], Influenza: ['Influenza'],
};

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, ' ').replace(/\s+/g, ' ')
  .toLowerCase().trim();

const known = new Map<Lang, Map<string, string>>();

// The English words for a condition, or the words as typed when the page does not know them.
export function conditionInEnglish(text: string, lang: Lang): string {
  let words = known.get(lang);
  if (!words) {
    words = new Map(SUGGESTED.map((english, index) => [fold(SUGGESTED_IN[lang][index]!), english]));
    if (lang === 'it') {
      for (const [english, names] of Object.entries(ITALIAN)) {
        names.forEach((name) => words!.set(fold(name), english));
      }
    }
    known.set(lang, words);
  }
  return words.get(fold(text)) ?? text.trim();
}

export function suggestedIn(lang: Lang): string[] {
  return SUGGESTED_IN[lang];
}

// What the condition field offers while an Italian visitor types.
export function offeredIn(lang: Lang): string[] {
  return lang === 'it' ? Object.values(ITALIAN).map(([name]) => name!).sort((a, b) => a.localeCompare(b, 'it')) : [];
}
