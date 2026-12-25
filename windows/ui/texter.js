.pragma library
// Every word of the menu, in Swedish and English. The language is that of the computer.
var T = {
    sv: {pa: "Levande bakgrund", av: "Av: din vanliga bild visas", hamnen: ["Västra Hamnen", "Med dagens väder"], rymden: ["Stjärnsystem", "En plats om dagen"], fonster: ["Fönstret i rymden", "En planet i taget"], egna: ["Egna bilder", "Dina egna foton"],
        bilder: "Bilder", filer: "Välj bilder …", mapp: "Välj en mapp …", byt: "Byt bild", s300: "5 min", s1800: "30 min", s3600: "1 timme", s86400: "Varje dag", nasta: "Nästa bild", visas: "Ovanpå", allt: "Klocka och väder", klocka: "Bara klockan", inget: "Ingenting", vadret: "Vädret är det i Malmö.",
        skarmar: "Skärmar", skarm: "Skärm", skarmar_: "Klicka på en skärm för att ta bort bakgrunden där, eller få den tillbaka.",
        vader: "Väder", tid: "Tid på dygnet", arstid: "Årstid", plats: "Plats", planet: "Planet", not: "Klockan och texten visar alltid det riktiga vädret. Efter en halvtimme gör bilden det också.",
        ibild: "I bilden", auto_: "Auto: som i verk\u00adligheten just nu", noll: "Nollställ", auto: "Auto", off: "Av", on: "På", lage: "Läge", quiet: "Lugnt", full: "Allt på", lage_: "Allt på är finast, men datorn arbetar mer.",
        start: "Starta med Windows", kallor: "Bilder och källor", fel: "Rapportera fel", avsluta: "Avsluta",
        people: "Människor", planes: "Flygplan", homes: "Ljus i husen", boats: "Båtar", lamps: "Gatlyktor", birds: "Fåglar", bridge: "Tåg på bron",
        nu: "Nu", klart: "Klart", mulet: "Mulet", regn: "Regn", dimma: "Dimma", sno: "Snö", storm: "Storm", morgon: "Morgon", dag: "Dag", kvall: "Kväll", skymning: "Skymning", natt: "Natt", "var": "Vår", sommar: "Sommar", host: "Höst", vinter: "Vinter",
        dagens: "Dagens", alfa: "Alfa Centauri", kepler16: "Kepler-16 b", betelgeuse: "Betelgeuse", trappist: "TRAPPIST-1", orion: "Orion", merkurius: "Merkurius", venus: "Venus", jorden: "Jorden", manen: "Månen", mars: "Mars", jupiter: "Jupiter", saturnus: "Saturnus"},
    en: {pa: "Living wallpaper", av: "Off: your ordinary picture is shown", hamnen: ["Västra Hamnen", "Malmö, today's weather"], rymden: ["Star systems", "One place a day"], fonster: ["Window in space", "One planet at a time"], egna: ["My pictures", "Your own photos"],
        bilder: "Pictures", filer: "Choose pictures …", mapp: "Choose a folder …", byt: "Change", s300: "5 min", s1800: "30 min", s3600: "1 hour", s86400: "Every day", nasta: "Next picture", visas: "On top", allt: "Clock and weather", klocka: "Only the clock", inget: "Nothing", vadret: "The weather is that of Malmö, Sweden.",
        skarmar: "Screens", skarm: "Screen", skarmar_: "Click a screen to take the wallpaper away from it, or to get it back.",
        vader: "Weather", tid: "Time of day", arstid: "Season", plats: "Place", planet: "Planet", not: "The clock and the words always show the real weather. After half an hour the picture does too.",
        ibild: "In the picture", auto_: "Auto: as it really is right now", noll: "Reset", auto: "Auto", off: "Off", on: "On", lage: "Mode", quiet: "Calm", full: "All out", lage_: "All out looks best, but the computer works harder.",
        start: "Start with Windows", kallor: "Pictures and sources", fel: "Report a problem", avsluta: "Quit",
        people: "People", planes: "Planes", homes: "Lights at home", boats: "Boats", lamps: "Street lamps", birds: "Birds", bridge: "Trains",
        nu: "Now", klart: "Clear", mulet: "Overcast", regn: "Rain", dimma: "Fog", sno: "Snow", storm: "Storm", morgon: "Morning", dag: "Day", kvall: "Evening", skymning: "Dusk", natt: "Night", "var": "Spring", sommar: "Summer", host: "Autumn", vinter: "Winter",
        dagens: "Today's", alfa: "Alpha Centauri", kepler16: "Kepler-16 b", betelgeuse: "Betelgeuse", trappist: "TRAPPIST-1", orion: "Orion", merkurius: "Mercury", venus: "Venus", jorden: "Earth", manen: "The Moon", mars: "Mars", jupiter: "Jupiter", saturnus: "Saturn"}
};
function ord(locale) { return locale.startsWith("sv") ? T.sv : T.en; }
