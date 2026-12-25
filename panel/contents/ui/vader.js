.pragma library
// To look at in Västra Hamnen, chosen in the panel: a season, a weather, a time of the day, or all of them. What set_force() in weather/vader.py takes; "" = as it is now. The clock and the weather in words always show the real ones.
// The pictures vader-<key>.jpg are made by tools/panel-pictures.sh vader, which reads the lines below, one per key.
var spec = {
    "": "",
    "klart": "cover=.08,wind=2,gust=3,rain=0,snow=0,fog=0",
    "mulet": "cover=1,wind=6,gust=9,from=250,rain=0,snow=0,fog=0",
    "regn": "cover=1,wind=8,gust=13,from=230,rain=4,snow=0,fog=0,temp=8",
    "dimma": "cover=.15,wind=1,gust=2,from=240,rain=0,snow=0,fog=.7,temp=4",
    "sno": "cover=1,wind=3,gust=5,from=60,rain=0,snow=.6,fog=0,temp=-2",
    "storm": "cover=.85,wind=22,gust=31,from=270,rain=1,snow=0,fog=0,temp=7"
};
var tid = {
    "": "",
    "morgon": "at=morning",
    "dag": "at=day",
    "kvall": "at=evening",
    "skymning": "at=dusk",
    "natt": "at=night"
};
var arstid = {
    "": "",
    "var": "season=spring",
    "sommar": "season=summer",
    "host": "season=autumn",
    "vinter": "season=winter"
};
var namn = {"": "Nu", "var": "Vår", sommar: "Sommar", host: "Höst", vinter: "Vinter", klart: "Klart", mulet: "Mulet", regn: "Regn", dimma: "Dimma", sno: "Snö", storm: "Storm", morgon: "Morgon", dag: "Dag", kvall: "Kväll", skymning: "Skymning", natt: "Natt"};
function ihop(v, t, a) { return [arstid[a] ?? "", tid[t] ?? "", spec[v] ?? ""].filter(x => x).join(",") || "off"; }
// the choices in a spec the collector holds: "" where nothing is forced, "-" when it is something else (tools/force.sh)
function delar(s) {
    if (!s || s === "off") return {vader: "", tid: "", arstid: ""};
    for (const v in spec) for (const t in tid) for (const a in arstid) if (ihop(v, t, a) === s) return {vader: v, tid: t, arstid: a};
    return {vader: "-", tid: "-", arstid: "-"};
}
