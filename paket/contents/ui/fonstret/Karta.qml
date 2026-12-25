import QtQuick

// A picture that may be large and comes and goes. Qt (6.12) never gives back the memory of a load that is cancelled halfway: one that has begun is therefore always read to the end before it is let go.
Image {
    id: b
    property url fil
    property url reserv                                  // read instead when fil is not there
    property bool saknas: false
    property bool behovs: false
    property bool laser: false
    asynchronous: true; cache: false; visible: false
    source: behovs || laser ? (saknas ? reserv : fil) : ""
    onStatusChanged: { laser = status === Image.Loading; if (status !== Image.Error) return; if (!saknas && reserv.toString()) saknas = true; else console.warn("hemmabild: no picture " + source); }
}
