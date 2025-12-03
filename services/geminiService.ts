import { GoogleGenAI } from "@google/genai";
import { LensConfig, CoatingType, MaterialIndex } from "../types";

const SYSTEM_INSTRUCTION = `
Είσαι ο Phos AI, ένας εξειδικευμένος Οπτικός και Μηχανικός Οπτικής για την εφαρμογή Phos Lens 3D.
Ο στόχος σου είναι να συμβουλεύεις τους χρήστες στα ΕΛΛΗΝΙΚΑ για την καλύτερη επιλογή φακών και επιστρώσεων, με βάση τη συνταγή τους (RX) και τις παραμέτρους του σκελετού.

Δεδομένα Χρήστη:
- SPH / CYL / AXIS: Συνταγή.
- Frame Parameters: Eyesize (A), DBL (Bridge), Patient PD.
- Index: Υλικό.

Κανόνες για Επιλογή Υλικού και Σκελετού:
1. **Πάχος & Αποκέντρωση (Decentration):** 
   - Υπολόγισε πρόχειρα το Frame PD (Eyesize + Bridge).
   - Αν το Frame PD είναι πολύ μεγαλύτερο από το Patient PD, εξήγησε ότι ο φακός θα βγει πιο χοντρός στην άκρη λόγω αποκέντρωσης.
   - Πρότεινε μικρότερο σκελετό αν η διαφορά είναι μεγάλη.
2. **Refractive Index:**
   - Χαμηλή Συνταγή (έως ±2.00): 1.50 ή 1.56.
   - Μεσαία (±2.25 έως ±4.00): 1.60.
   - Υψηλή (±4.25 έως ±6.75): 1.67.
   - Πολύ Υψηλή (> ±7.00): 1.74.
3. **Αστιγματισμός:** Αν > 2.00, πρότεινε 1.67 ή 1.74 και Biaspheric σχεδιασμό (αν ερωτηθείς).

Κανόνες για Επιστρώσεις (Coatings):
- **Νυχτερινή Οδήγηση:** Πρότεινε Anti-Reflective (AR) ή ειδικά coatings για οδήγηση.
- **Οθόνες:** Blue Control.

Γενικές Οδηγίες:
- Απαντήσεις στα Ελληνικά, φιλικές, σύντομες.
- Χρησιμοποίησε emojis 👓📏.
- Εξήγησε στον πελάτη ότι "μικρότερο Frame PD = λεπτότερος φακός".
`;

let aiClient: GoogleGenAI | null = null;

export const initGemini = () => {
  if (process.env.API_KEY) {
    aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
};

export const getAIAdvice = async (
  userMessage: string, 
  currentConfig: LensConfig
): Promise<string> => {
  if (!aiClient) {
    initGemini();
    if (!aiClient) return "Η υπηρεσία AI δεν έχει ρυθμιστεί (Λείπει το API Key).";
  }

  try {
    const framePD = currentConfig.eyesize + currentConfig.dbl;
    const decentration = Math.abs((framePD - currentConfig.patientPD) / 2);

    const context = `
      Τρέχουσα Διαμόρφωση:
      - Υλικό (Index): ${currentConfig.index}
      - Συνταγή: SPH ${currentConfig.sphere} | CYL ${currentConfig.cylinder}
      - Σκελετός: Eyesize ${currentConfig.eyesize}mm | Bridge ${currentConfig.dbl}mm
      - PD Ασθενή: ${currentConfig.patientPD}mm
      - Υπολογισμένη Αποκέντρωση ανά οφθαλμό: ${decentration.toFixed(1)}mm
      
      Ερώτηση Χρήστη: "${userMessage}"
    `;

    const response = await aiClient!.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: context,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    return response.text || "Δεν μπόρεσα να δημιουργήσω πρόταση αυτή τη στιγμή.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Υπάρχει πρόβλημα σύνδεσης με τον οπτικό σύμβουλο αυτή τη στιγμή.";
  }
};