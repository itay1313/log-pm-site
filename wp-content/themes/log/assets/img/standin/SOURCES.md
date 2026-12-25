# Stand-in photographs

Stock that fills the two galleries until LOG uploads its own pictures. `log_standins()` in `inc/helpers.php`
serves them only while the gallery fields are empty: the moment an editor adds a picture in wp-admin, the real
ones take over and none of these show.

From Unsplash (or Pexels, where it says so) under the Unsplash and Pexels Licenses (free, commercial use, no credit required; not for resale as-is).
Squares are 640 px, the careers ones 1000 x 750, each with a smaller `-s` copy for phones (tools/webp-sizes.py). Page: `unsplash.com/photos/<id>`.

| File | Where | What | Unsplash id |
|---|---|---|---|
| `jlm-1.webp` | About, "ירושלים" | Light rail on Jaffa Road | 6UJDY5wM9Ek |
| `jlm-2.webp` | About, "ירושלים" | Stone apartment building with balconies | npd6E8EkxAA |
| `jlm-3.webp` | About, "ירושלים" | Stone building, palms and the tram by the wall | ZKPl5OIvY7k |
| `tlv-1.webp` | About, "תל אביב" | White Bauhaus curve over treetops | 7w4Zl66nlSY |
| `tlv-2.webp` | About, "תל אביב" | Boulevard with palms, walkers and cyclists | VKR9gNMlJpE |
| `tlv-3.webp` | About, "תל אביב" | The Ayalon and the towers at night | LJzggyttyMQ |
| `life-1.webp` | About, "אירועים ויום עבודה" | Three people over a floor plan, from above | PZilVx5rWF4 |
| `life-2.webp` | About, "אירועים ויום עבודה" | A team standing over spread-out drawings | Pexels 5922211 |
| `life-3.webp` | About, "אירועים ויום עבודה" | A man at a desk with a model | WUY0W2RSiBw |
| `careers-1.webp` | Careers, "איך זה נראה" | Two people over a plan, drawings on the screens | Pexels 5582590 |
| `careers-2.webp` | Careers, "איך זה נראה" | A team around a floor plan, from above | Pcd-BfyCgOA |
| `careers-3.webp` | Careers, "איך זה נראה" | Scale model of a neighbourhood | YYaMk1sDKq4 |
| `careers-4.webp` | Careers, "איך זה נראה" | Hands on a floor plan | Pexels 8962799 |
| `careers-5.webp` | Careers, "איך זה נראה" | A city map, pencils and a hand marking it | qoAIlAmLJBU |

The openings of the control company and About pages are not here: they use LOG's own photographs from
`uploads/log-brand/` (`aerial.jpg`, `team.jpg`), through `log_own_photo()`. The careers page opens on
stock, `assets/img/about-team-*.webp` (`log_team_standin()`, Pexels 6248980), which also covers About where `team.jpg` is missing.

Look at a picture at full size before it goes in: no other company's name or logo, no readable text about another subject,
no other trade's materials (25.12.2026: "Diabetes Advocacy", "SABLE FLOW" and a table of fabrics had stood here).

## Projects (`projects/`)

Real Israeli cities on the tile and the opening of a project that has no photograph yet. They are not LOG's projects, and
the page says so ("התמונות להמחשה"). `log_project_standin()` in `inc/helpers.php` deals them out; a featured image on the
project replaces its stand-in. Each frame is `<name>.webp` (800 x 600) and `<name>-wide.webp` (1440 x 1080), cut and
graded from the original by `tools/project-photos.py`.

All from Pexels under the Pexels License (free, commercial use, no credit required; not for resale as-is).
Page: `pexels.com/photo/<id>`.

| Frames | Place | Photographer | Pexels id |
|---|---|---|---|
| `quarter`, `courts` | Modi'in | Shay Safrai | 9737117 |
| `houses` | Holon | Ofir Eliav | 4192246 |
| `blocks` | Holon | Ofir Eliav | 4192245 |
| `circle`, `slope` | Umm al-Fahm | Abdallah Agbaria | 17767300 |
| `roofs`, `school` | Umm al-Fahm | Abdallah Agbaria | 27132500 |
| `gold`, `old-north` | Tel Aviv | Kelly | 17291321 |
| `tower`, `pair` | Tel Aviv | Kelly | 17291332 |
| `terraces` | Tel Aviv | Kelly | 17291327 |
| `site` | Tel Aviv | Kelly | 17291326 |
| `ayalon`, `offices` | Tel Aviv and Ramat Gan | Ann Perkas | 14971894 |
| `slabs`, `cranes` | Tel Aviv | Ann Perkas | 14971895 |
| `balconies` | Tel Aviv | Olga Shenderova | 18844906 |
| `facade` | Ramat Gan | Angela García | 1530355 |
| `haifa-1` | Haifa | Kelly | 17291340 |
| `haifa-2` | Haifa | Regan D'Souza | 34793422 |
| `netanya` | Netanya | Andres Figueroa | 19400722 |
| `ashdod-1`, `ashdod-2` | Ashdod | Lio Voo | 12719834, 12719775 |
| `ashkelon` | Ashkelon | Lio Voo | 12915535 |
