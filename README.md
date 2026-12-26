# <img src="docs/pictures/icon.png" width="44" alt=""> Living Wallpaper

A desktop wallpaper for Windows that shows a real place as it looks there right now: Västra Hamnen in Malmö, New York, Tokyo, the Sahara or the pyramids in Giza. If it rains there, it rains on the screen. When the sun goes down, the lamps come on and the windows light up one by one. There is also a cabin by a mountain lake in Norway. It does not exist, but the weather there does. You can also look at planets and stars, or use your own pictures.

It is free, with no advertising and no account.

![New York from afternoon to night](docs/pictures/nyc-film.webp)

New York from afternoon to night in nine seconds. On your screen it takes as long as it takes there.

![The Sahara from sunset until the Milky Way stands above the dunes](docs/pictures/sahara-film.webp)

The Sahara, from sunset until the Milky Way stands above the dunes. The caravan lights its lanterns when it gets dark.

![The cabin by the lake on a winter night](docs/pictures/cabin-winter-night.jpg)

New in 1.9.1: the cabin by the lake, here on a clear winter night.

## Get it

**Microsoft Store:** on its way. That will be the easiest: Microsoft checks and signs the app, so Windows does not ask anything, and it is updated by itself. The link will be here.

**`Living.wallpaper.setup.exe`** from [Releases](https://github.com/franke112/living-wallpaper/releases/latest): the same program, now.

### Why does Windows warn about the file?

Because I have not signed it. A certificate costs several hundred dollars a year, and this is free. Windows then says "Windows protected your PC". It does not say that something is wrong with the file, only that it does not know who made it. If you want to run it, press **More info** and then **Run anyway**.

You do not have to take my word for what is in it:

- The file is built by GitHub from the code you see here, not on my computer. You can read [how](.github/workflows/release.yml), and check that your file is the one that GitHub built: `gh attestation verify Living.wallpaper.setup.exe --repo franke112/living-wallpaper`
- Its checksum (SHA-256) is beside it in the release. In PowerShell: `Get-FileHash Living.wallpaper.setup.exe`

Some computers, often at work or with Smart App Control, do not let unknown programs through at all. Do not turn off your protection for this. Wait for the Store instead, it is the same app.

It installs for you only and does not ask for an administrator. You remove it in Settings > Apps, and your choices go with it.

**You need** Windows 11 or 10 (1809 or later), 64-bit, and a graphics card with Direct3D 11. I have only used it on Windows 11.

## What it shows

<table>
<tr>
<td width="50%"><img src="docs/pictures/nyc-night.jpg" alt="New York at night"><br>New York</td>
<td width="50%"><img src="docs/pictures/tokyo-night.jpg" alt="Tokyo at night"><br>Tokyo</td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/sahara-stars.jpg" alt="The Milky Way over the Sahara"><br>The Milky Way over the Sahara</td>
<td width="50%"><img src="docs/pictures/giza-sunrise.jpg" alt="Sunrise in Giza"><br>Sunrise in Giza</td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/cabin-summer-day.jpg" alt="The cabin on a day in July"><br>The cabin in July</td>
<td width="50%"><img src="docs/pictures/cabin-autumn.jpg" alt="The cabin in October, with yellow birches"><br>The cabin in October</td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/nyc-fireworks.jpg" alt="Fireworks"><br>Fireworks</td>
<td width="50%"><img src="docs/pictures/nyc-dusk.jpg" alt="Dusk in New York"><br>Dusk in New York</td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/malmo-thunder.jpg" alt="Lightning by the Öresund Bridge"><br>Thunder over the Öresund</td>
<td width="50%"><img src="docs/pictures/malmo-aurora.jpg" alt="Northern lights over Västra Hamnen in Malmö"><br>Northern lights over Malmö</td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/tokyo-storm.jpg" alt="Tokyo in a storm"><br>Tokyo in a storm</td>
<td width="50%"><img src="docs/pictures/planet-earth.jpg" alt="The Earth"><br>The Earth, with day and night where they are now</td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/time-evening.jpg" alt="A summer evening"><br>A summer evening</td>
<td width="50%"><img src="docs/pictures/weather-storm.jpg" alt="Storm, gusts of 31 m/s"><br>Storm, gusts of 31 m/s</td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/time-night.jpg" alt="Christmas Eve, half past seven"><br>Christmas Eve, half past seven</td>
<td width="50%"><img src="docs/pictures/season-winter.jpg" alt="January, with snow on the ground"><br>January, with snow on the ground</td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/planet-saturn.jpg" alt="Saturn"><br>Saturn</td>
<td width="50%"><img src="docs/pictures/star-orion.jpg" alt="The Trapezium in the Orion Nebula"><br>The Trapezium in the Orion Nebula</td>
</tr>
</table>

- **Västra Hamnen.** The sun, the moon and the stars stand where they really are. The wind is the one measured at the coast, and it moves the clouds, the waves, the trees and the rain in the same direction. The ferry to Germany follows its timetable, and the planes to Copenhagen land in the direction that fits the wind.
- **New York and Tokyo.** Photographs from Rockefeller Center and from Shibuya, taken at different hours, that go over into each other as the sun goes down there. The clock, the sky and the weather are the city's own.
- **The Sahara and the pyramids.** Not photographs: the sand, the stones and the caravan are computed. The stars and the Milky Way are the real ones.
- **The cabin by the lake.** An imagined log cabin in western Norway, with the real light and weather of that part of the country. The lamps are lit at dusk, the smoke from the chimney goes with the wind, the lake ripples and mirrors the sky, and the waterfalls run. Snow lies from November to the middle of April, and the birches are yellow in the autumn. I made the pictures of it with Google's AI, Nano Banana. The sky, the water, the smoke and the weather are the program's own.
- **The great moments.** Thunderstorms, sunbeams, burning sunsets, rainbows and shooting stars come by themselves when the weather is right, and northern lights in Malmö and over the cabin. There are fireworks on New Year's Eve. You can also choose them in the menu.
- **Star systems.** Five real ones, one a day. How a planet around another star looks up close is a guess, nobody has seen one.
- **Window in space.** Close to one planet at a time.
- **My pictures.** Your own photos, a few or a whole folder. They change every five minutes to every day, and every screen gets its own. They are read where they lie and never leave your computer. JPG, PNG, WebP and BMP, and the iPhone's HEIC if your Windows can open it (Windows 11 normally can).

![One day in August, five minutes for every frame](docs/pictures/day.webp)

One day in August in Malmö in eight seconds, from before sunrise to night.

[![The film in 4K on YouTube](docs/pictures/film-4k.jpg)](https://www.youtube.com/watch?v=b_Uo-rqUTL0)

The film: three and a half minutes in 4K with all the places, cut to a song I made in Suno. I chose the weather and the time for every scene, and the sunsets run faster than in reality. Click the picture to see it on YouTube. The [first film](https://www.youtube.com/watch?v=TxgdNqt3_c4), only from the harbour in Malmö, is still there too.

## How it got here

It began on 23 December 2026 as a picture of my home network, only for my own computer. On the fourth day it was five real places, a cabin that does not exist and a part of space: about twenty versions, just over 170 commits and more than 15,000 lines of code. 90 shaders draw the light, the clouds, the water, the rain and the sand.

The night in New York was the hardest. This is the same night in eight of the versions:

![The same night in New York in eight versions: drawn, too much light, grey, too black, red, blue and purple, nearly, and the one that stayed](docs/pictures/eight-nights.jpg)

First the houses were drawn, and it looked like an old game. Then they became photographs, and the day and the dusk were good at once. The night was too light, then grey, then so black that the houses were gone, then red, then purple. The purple one was right by every number we measured, and it was the worst of them all. In the end I found two night pictures that I liked, and the light of the lamps and the walls was measured in those. New York is now the model for the next city.

The sea took its time too. At first the waves rolled out from land. Then they stopped as if they had hit a wall of glass. Now every wave is its own, the big ones go over the stones and up on the walk, and the stones are dark while they are wet.

![The storm, as it moves](docs/pictures/storm.webp)

## The menu

<img src="docs/pictures/windows-menu.png" align="right" width="380" alt="The menu, in English">

Click the icon by the clock. It may be under the small arrow the first time.

- which place you want to see, and on which screens
- for the harbour in Malmö: which town the weather comes from, anywhere in the world. The picture is still the harbour, but the sun, the dark and the season follow your town
- another weather, time of day or season, in any mix. After half an hour it goes back to the real one
- thunder, a sunset, a rainbow or fireworks, right now
- people, planes, boats, birds, trains and lights, each on its own: as in reality, always, or never
- **Calm**, which is easy on the computer, or **All out**, which looks best
- start with Windows, or not

Everything is in Swedish or English, after the language of your computer.

It stops when a window covers it, when the computer is locked and when the screens go off. While you play or watch a film in full screen, or save battery, the picture stands still. If the graphics card has too much to do, the picture is made simpler by itself.

<br clear="right">

## What it costs

On my computer (RTX 3080, two 4K screens, Calm): 1 to 4 % of the graphics card in the harbour, in the cities and at the cabin, and nothing I can measure when it is covered. It uses about 600 MB on the graphics card for one 4K screen and 1.1 GB for two.

## Privacy

It collects nothing. It fetches the weather for Malmö from SMHI and the Swedish Maritime Administration. New York, Tokyo, the Sahara, the pyramids and the cabin get their weather from [Open-Meteo](https://open-meteo.com), which is then told the position of that place. If you choose another town for the harbour, the name you search for and the town's position (to about a kilometre) go to Open-Meteo too, and the weather comes from there instead. Like every request on the internet that shows them your IP address. The app never asks Windows where you are. Your choices are saved on your own computer.

## If something goes wrong

Press **Report a problem** in the menu. It opens a text file with what the app knows: its version, Windows, the graphics card, the screens and the latest errors. Your user name and the names of your pictures are left out. Nothing is sent by itself. Read it, and put it in [an issue](https://github.com/franke112/living-wallpaper/issues/new/choose) if you want help.

## What is not good yet

- The light summer night is too dark, and night clouds are flat.
- In New York and Tokyo snow falls, but it does not stay on the roofs. The Statue of Liberty is larger than she looks from there, and on clear autumn evenings the Milky Way stands above the city, which nobody sees from Manhattan. I wanted both to be seen.
- At the cabin the snow on the ground follows the date, not the weather. If it snows there in October, it falls but does not stay.
- In another town the wind is a forecast, not measured, and only Malmö shows how warm the water is.
- I have only run it on one computer with a real graphics card. It should work on the others, but I have not seen it.

There is a version for Linux (KDE Plasma 6) too. It is not here yet.

## How it works

- Turning Torso, the houses and the bridge are a 3D model built from map data and measurements. Shadows and light are calculated in advance for 63 directions of the sun, and mixed live.
- The surfaces of the houses, the grass, the stones and the far shore come from a real photo from 2017.
- New York and Tokyo are photographs taken from the same spot at different hours, laid on each other. The windows are taken apart from the walls, so that they can be lit and put out one at a time.
- The cabin is nine AI pictures of the same place, in three seasons and from day to night, that lie exactly on each other. The program has worked out how far away every ridge and tree is, so that fog and rain lie between them.
- The clouds are photographed skies, taken apart and lit again by the sun of the moment.
- The waves follow the measured wind and how much open water there is in that direction.

It is Python and Qt (PySide6), with shaders in GLSL that are compiled for Direct3D 11. An AI agent, [Claude Code](https://claude.com/claude-code), wrote the code. I decided what it should do and said so when it looked wrong.

To run it from the code you need 64-bit Python 3.10 or later. The first start fetches Qt, about 250 MB:

```
windows\start.bat              behind the icons
windows\start.bat --window     in an ordinary window
```

To build the installer yourself, do as in [release.yml](.github/workflows/release.yml).

## Licence

The code is [MIT](LICENSE). The pictures it is made of have their own licences, all of them in [CREDITS.txt](CREDITS.txt):

- The harbour is made from the photo [Turning Torso Malmö (1057)](https://commons.wikimedia.org/wiki/File:2017-06-08_Turning_Torso_Malm%C3%B6_(1057).jpg) by Eduard47, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). It is changed: the light, the cars and the people are taken out, and night, seasons and weather are added. The files made from it, and the pictures of the harbour here, have the same licence.
- New York is made from photographs by Domenico Convertini ([CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)), Tony Hisgett (CC BY 2.0) and L-BBE (CC BY 3.0), and the pictures of New York here are CC BY-SA 2.0. Tokyo is made from two photographs by David Kernan ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). All of them are changed: the light, the colours, the windows and the sky.
- The cabin is made from pictures by Google's AI (Nano Banana in the Gemini app), from words and not from a photograph.
- The winter ground in the harbour was made from the harbour photo with Google's AI (Nano Banana in the Gemini app).
- Planets: Solar System Scope (CC BY 4.0), NASA and USGS. Skies: Poly Haven, CC0. Stars: ESA Hipparcos. Weather: SMHI, and [Open-Meteo](https://open-meteo.com) (CC BY 4.0) for other towns, with place names from GeoNames. Maps: OpenStreetMap contributors.
- Qt and PySide6: LGPL 3.0. The font Adwaita Sans: SIL Open Font License 1.1.
