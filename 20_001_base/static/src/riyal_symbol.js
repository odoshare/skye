/*
 * Saudi Riyal: the official symbol (U+20C1, drawn by the "Odo20 Riyal" font of base.scss) instead of the symbol of
 * the currency ("SR", "ر.س", "SAR", "﷼") in all the amounts of the screens (invoices, vouchers, lists, dashboards...).
 * The symbol is on the left of the number (after the amount when reading Arabic). Only the display changes; the
 * currency in the database stays as it is.
 */
import { currencies } from "@web/core/currency";

export const RIYAL = "⃁";
const SAR_SYMBOLS = new Set(["SR", "ر.س", "ر.س.", "SAR", "﷼", "ريال", RIYAL]);

for (const currency of Object.values(currencies)) {
    if (currency && SAR_SYMBOLS.has((currency.symbol || "").trim())) {
        currency.symbol = RIYAL;
        currency.position = "before";
    }
}
