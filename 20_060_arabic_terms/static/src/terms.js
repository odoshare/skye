/** 20_060_arabic_terms: Skye's Arabic wording in the screens.
 *  The translations of every module are corrected once they are loaded, before the screens are drawn:
 *  "تصديق" (Odoo's word for Validate) becomes "اعتماد" (also inside التصديق، لتصديق، تصديقها ...). */
import { translatedTerms, translatedTermsGlobal, translationIsReady } from "@web/core/l10n/translation";

const TERMS = [["تصديق", "اعتماد"]];

function fixDict(dict) {
    if (!dict) {
        return;
    }
    for (const key of Object.keys(dict)) {
        let value = dict[key];
        if (typeof value !== "string") {
            continue;
        }
        for (const [from, to] of TERMS) {
            if (value.includes(from)) {
                value = value.replaceAll(from, to);
            }
        }
        dict[key] = value;
    }
}

translationIsReady.then(() => {
    for (const module of Object.keys(translatedTerms)) {
        fixDict(translatedTerms[module]);
    }
    fixDict(translatedTermsGlobal);
});
