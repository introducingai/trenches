"use client";

import {
  generateBattlePack as generateMaterialBankBattlePack,
  type GenerateBattlePackInput,
} from "./material-bank";

export type { BattlePackEntryMode, BattlePackGenerationMode, GenerateBattlePackInput } from "./material-bank";

export async function generateBattlePack(input: GenerateBattlePackInput) {
  return generateMaterialBankBattlePack(input);
}
