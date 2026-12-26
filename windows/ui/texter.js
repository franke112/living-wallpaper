.pragma library
// Every word of the menu, in Swedish and English. The language is that of the computer.
var T = {
    sv: {pa: "Levande bakgrund", av: "Av: din vanliga bild visas", hamnen: ["Västra Hamnen", "Med dagens väder"], rymden: ["Stjärnsystem", "En plats om dagen"], fonster: ["Fönstret i rymden", "En planet i taget"], egna: ["Egna bilder", "Dina egna foton"],
        nya: {sahara: 1, giza: 1, nyc: 1, tokyo: 1}, sahara: ["Sahara", "Sand och stjärnor"], giza: ["Pyramiderna", "Giza, Egypten"], nyc: ["New York", "Från Rockefeller Center"], tokyo: ["Tokyo", "Från Shibuya"],
        stars: "Stjärnhimmel", people_sahara: "Karavan", lamps_sahara: "Lyktor", people_giza: "Karavan", lamps_giza: "Ljus på pyramiderna", lamps_nyc: "Gator och skyltar", lamps_tokyo: "Gator och skyltar", sunset_giza: "Soluppgång", sunset_tokyo: "Soluppgång",
        bilder: "Bilder", filer: "Välj bilder …", mapp: "Välj en mapp …", byt: "Byt bild", s300: "5 min", s1800: "30 min", s3600: "1 timme", s86400: "Varje dag", nasta: "Nästa bild", visas: "Ovanpå", allt: "Klocka och väder", klocka: "Bara klockan", inget: "Ingenting", vadret: "Vädret är det i ",
        ort: "Väder från: ", ort_: "Välj orten vars väder du vill se", sok: "Skriv din ort …", hem: "Västra Hamnen i Malmö, där vinden mäts på plats", ingen: "Ingen ort heter så.", natfel: "Sökningen nådde inte fram. Har datorn internet?", stang: "Stäng", medvader: "Med vädret i ",
        ortnot: "Bilden visar alltid hamnen i Malmö, men solen, mörkret, vädret och årstiden är din orts. Namnet du söker på och ortens ungefärliga läge skickas till vädertjänsten Open-Meteo, inget annat.",
        skarmar: "Skärmar", skarm: "Skärm", skarmar_: "Klicka på en skärm för att ta bort bakgrunden där, eller få den tillbaka.",
        vader: "Väder", tid: "Tid på dygnet", arstid: "Årstid", plats: "Plats", planet: "Planet", not: "Klockan och texten visar alltid det riktiga vädret. Efter en halvtimme gör bilden det också.",
        ibild: "I bilden", auto_: "Auto: som i verk\u00adligheten just nu", noll: "Nollställ", auto: "Auto", off: "Av", on: "På", lage: "Läge", quiet: "Lugnt", full: "Allt på", lage_: "Allt på är finast, men datorn arbetar mer.",
        start: "Starta med Windows", kallor: "Bilder och källor", fel: "Rapportera fel", avsluta: "Avsluta",
        people: "Människor", planes: "Flygplan", homes: "Ljus i husen", boats: "Båtar", lamps: "Gatlyktor", birds: "Fåglar", bridge: "Tåg på bron", meteors: "Stjärnfall", fireworks: "Fyrverkeri",
        himmel: "Himlen", himmel_: "Auto: de kommer av sig själva när vädret passar. Den du väljer visas nu.", sunset: "Solnedgång", rays: "Solstrålar", thunder: "Åska", aurora: "Norrsken", rainbow: "Regnbåge",
        nu: "Nu", klart: "Klart", mulet: "Mulet", regn: "Regn", dimma: "Dimma", sno: "Snö", storm: "Storm", morgon: "Morgon", dag: "Dag", kvall: "Kväll", skymning: "Skymning", natt: "Natt", "var": "Vår", sommar: "Sommar", host: "Höst", vinter: "Vinter",
        dagens: "Dagens", alfa: "Alfa Centauri", kepler16: "Kepler-16 b", betelgeuse: "Betelgeuse", trappist: "TRAPPIST-1", orion: "Orion", merkurius: "Merkurius", venus: "Venus", jorden: "Jorden", manen: "Månen", mars: "Mars", jupiter: "Jupiter", saturnus: "Saturnus"},
    en: {pa: "Living wallpaper", av: "Off: your ordinary picture is shown", hamnen: ["Västra Hamnen", "Malmö, today's weather"], rymden: ["Star systems", "One place a day"], fonster: ["Window in space", "One planet at a time"], egna: ["My pictures", "Your own photos"],
        nya: {sahara: 1, giza: 1, nyc: 1, tokyo: 1}, sahara: ["Sahara", "Sand and stars"], giza: ["The pyramids", "Giza, Egypt"], nyc: ["New York", "From Rockefeller Center"], tokyo: ["Tokyo", "From Shibuya"],
        stars: "Starry sky", people_sahara: "Caravan", lamps_sahara: "Lanterns", people_giza: "Caravan", lamps_giza: "Light on the pyramids", lamps_nyc: "Streets and signs", lamps_tokyo: "Streets and signs", sunset_giza: "Sunrise", sunset_tokyo: "Sunrise",
        bilder: "Pictures", filer: "Choose pictures …", mapp: "Choose a folder …", byt: "Change", s300: "5 min", s1800: "30 min", s3600: "1 hour", s86400: "Every day", nasta: "Next picture", visas: "On top", allt: "Clock and weather", klocka: "Only the clock", inget: "Nothing", vadret: "The weather is that of ",
        ort: "Weather from: ", ort_: "Choose the town whose weather you want to see", sok: "Type your town …", hem: "Västra Hamnen in Malmö, where the wind is measured on the spot", ingen: "No town has that name.", natfel: "The search did not get through. Is the computer online?", stang: "Close", medvader: "The weather of ",
        ortnot: "The picture always shows the harbour in Malmö, but the sun, the dark, the weather and the season are those of your town. The name you search for and the town's rough position are sent to the weather service Open-Meteo, nothing else.",
        skarmar: "Screens", skarm: "Screen", skarmar_: "Click a screen to take the wallpaper away from it, or to get it back.",
        vader: "Weather", tid: "Time of day", arstid: "Season", plats: "Place", planet: "Planet", not: "The clock and the words always show the real weather. After half an hour the picture does too.",
        ibild: "In the picture", auto_: "Auto: as it really is right now", noll: "Reset", auto: "Auto", off: "Off", on: "On", lage: "Mode", quiet: "Calm", full: "All out", lage_: "All out looks best, but the computer works harder.",
        start: "Start with Windows", kallor: "Pictures and sources", fel: "Report a problem", avsluta: "Quit",
        people: "People", planes: "Planes", homes: "Lights at home", boats: "Boats", lamps: "Street lamps", birds: "Birds", bridge: "Trains", meteors: "Shooting stars", fireworks: "Fireworks",
        himmel: "The sky", himmel_: "Auto: they come by themselves when the weather suits them. The one you choose is shown now.", sunset: "Sunset", rays: "Sunbeams", thunder: "Thunder", aurora: "Aurora", rainbow: "Rainbow",
        nu: "Now", klart: "Clear", mulet: "Overcast", regn: "Rain", dimma: "Fog", sno: "Snow", storm: "Storm", morgon: "Morning", dag: "Day", kvall: "Evening", skymning: "Dusk", natt: "Night", "var": "Spring", sommar: "Summer", host: "Autumn", vinter: "Winter",
        dagens: "Today's", alfa: "Alpha Centauri", kepler16: "Kepler-16 b", betelgeuse: "Betelgeuse", trappist: "TRAPPIST-1", orion: "Orion", merkurius: "Mercury", venus: "Venus", jorden: "Earth", manen: "The Moon", mars: "Mars", jupiter: "Jupiter", saturnus: "Saturn"}
};
function ord(locale) { return locale.startsWith("sv") ? T.sv : T.en; }
