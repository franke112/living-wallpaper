.pragma library
// Numbers and dates in words, for the clock and the weather in every scene.
var sprak = "sv";                                             // "en": the words in the picture in English. Set once, before any scene is made (windows/ui/Vagg.qml); in Linux they stay Swedish
function tal(x, d) { return x === undefined || x === null ? "–" : x.toFixed(d).replace(".", sprak === "en" ? "." : ",").replace("-", "\u2212"); }
function streck(g) { return (sprak === "en" ? ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] : ["N", "NO", "O", "SO", "S", "SV", "V", "NV"])[Math.round((((g % 360) + 360) % 360)/45) % 8]; }
var EN = {"Klart": "Clear", "Nästan klart": "Mostly clear", "Växlande molnighet": "Variable clouds", "Halvklart": "Partly cloudy", "Molnigt": "Cloudy", "Mulet": "Overcast", "Dimma": "Fog", "Lätta regnskurar": "Light showers", "Regnskurar": "Showers",
    "Kraftiga regnskurar": "Heavy showers", "Åska": "Thunder", "Lätta byar av snöblandat regn": "Light sleet showers", "Byar av snöblandat regn": "Sleet showers", "Kraftiga byar av snöblandat regn": "Heavy sleet showers", "Lätta snöbyar": "Light snow showers",
    "Snöbyar": "Snow showers", "Kraftiga snöbyar": "Heavy snow showers", "Lätt regn": "Light rain", "Regn": "Rain", "Kraftigt regn": "Heavy rain", "Lätt snöblandat regn": "Light sleet", "Snöblandat regn": "Sleet", "Kraftigt snöblandat regn": "Heavy sleet",
    "Lätt snöfall": "Light snow", "Snöfall": "Snow", "Ymnigt snöfall": "Heavy snow",
    "Merkurius": "Mercury", "Jorden": "Earth", "Månen": "The Moon", "Saturnus": "Saturn", "Neptunus": "Neptune", "det är här vi är": "this is where we are",
    "Alfa Centauri": "Alpha Centauri", "4,4 ljusår bort": "4.4 light-years away", "två solar som går runt varandra, ett varv på 80 år": "two suns circling each other, once in 80 years", "245 ljusår bort": "245 light-years away", "en planet med två solar": "a planet with two suns",
    "omkring 550 ljusår bort": "about 550 light-years away", "en röd superjätte: i vårt solsystem skulle den nå förbi asteroidbältet": "a red supergiant: in our solar system it would reach past the asteroid belt", "40 ljusår bort": "40 light-years away",
    "sedd från planeten e, vars yta ingen ännu har sett": "seen from planet e, whose surface nobody has seen yet", "Oriontrapetset": "The Trapezium in Orion", "omkring 1 300 ljusår bort": "about 1,300 light-years away", "unga stjärnor som får Orionnebulosan att lysa": "young stars that make the Orion Nebula shine"};
// a word or a line as it is to be shown. What has no translation stays as it is (tests/words.py sees that nothing is forgotten)
function pa(s) { return sprak === "en" && s ? EN[s] ?? s : s; }
// a distance or a time in words, from himlen.js
function matt(s) { return sprak !== "en" ? s : s.replace(/(\d)\s(?=\d{3})/g, "$1,").replace(/(\d),(\d)(?!\d\d)/, "$1.$2").replace("miljoner", "million").replace("sekunder", "seconds").replace("minuter", "minutes").replace(" tim ", " h "); }
// the moon, as vader.py says it: a phase, or the day it is full
function mane(s) { s = (s || "").toLowerCase(); return sprak !== "en" ? s : MANE[s] ?? s; }
var MANE = {"nymåne": "new moon", "tilltagande månskära": "waxing crescent", "första kvarteret": "first quarter", "tilltagande måne": "waxing gibbous", "fullmåne": "full moon", "avtagande måne": "waning gibbous", "sista kvarteret": "last quarter", "avtagande månskära": "waning crescent",
    "fullmåne i dag": "full moon today", "fullmåne i morgon": "full moon tomorrow", "fullmåne på måndag": "full moon on Monday", "fullmåne på tisdag": "full moon on Tuesday", "fullmåne på onsdag": "full moon on Wednesday", "fullmåne på torsdag": "full moon on Thursday",
    "fullmåne på fredag": "full moon on Friday", "fullmåne på lördag": "full moon on Saturday", "fullmåne på söndag": "full moon on Sunday"};
// the sun's times of the day, from himmel
function sol(h) { return h.sol === "aldrig" ? (sprak === "en" ? "no sunrise today" : "solen går inte upp") : h.sol === "alltid" ? (sprak === "en" ? "no sunset today" : "solen går inte ner") : h.upp ? (sprak === "en" ? "sun " : "sol ") + h.upp + "–" + h.ner : ""; }
function datum(d) { return sprak === "en" ? DAY[d.getDay()] + " " + d.getDate() + " " + MONTH[d.getMonth()] + "  ·  week " + vecka(d) : DAG[d.getDay()] + " " + d.getDate() + " " + MANAD[d.getMonth()] + "  ·  vecka " + vecka(d); }
var DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var DAG = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];
var MANAD = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
function vecka(d) { var x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), n = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - n); return Math.ceil(((x - Date.UTC(x.getUTCFullYear(), 0, 1))/864e5 + 1)/7); }
