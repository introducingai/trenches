export function validResident(value: unknown): string | null {
  if (value === "billposter-native" || value === "splicer-native") return value;
  return typeof value === "string" && /^(vandal|captionist)-(native|jersey|tailored)$/.test(value) ? value : null;
}
export function residentInfo(value: unknown) {
  const id = validResident(value);
  if (!id) return null;
  const [family,fit] = id.split("-");
  if (family === "billposter" || family === "splicer") {
    return {label: (family === "billposter" ? "Billposter" : "Splicer") + " · " + fit, image: "/residents/" + family + ".svg"};
  }
  const index = ["native","jersey","tailored"].indexOf(fit)+1;
  return {label:(family==="vandal"?"Vandal":"Captionist")+" · "+fit, image:"/residents/characters-"+family[0]+index+".jpg"};
}
