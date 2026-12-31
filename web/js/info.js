// Words shown in the game: places, what people say, and the recorded Sinhala voices.
export const NAMES = ['උතුරට|north', 'ඊසාන දෙසට|north-east', 'නැගෙනහිරට|east', 'ගිනිකොණ දෙසට|south-east', 'දකුණට|south', 'නිරිත දෙසට|south-west', 'බටහිරට|west', 'වයඹ දෙසට|north-west'];
const SHOES = ['පාවහන් සහ හිස්වැසුම් ගලවලා, සුදු ඇඳුමින් නිහඬව ඇතුළු වෙන්න.', 'Take off shoes and hats, dress modestly and keep quiet.'];
const MOSQ = ['පාවහන් ගලවලා, සම්පූර්ණයෙන් වැහෙන ඇඳුමකින්, යාච්ඤා කරන අයට බාධා නොකර යන්න.', 'Take off your shoes, cover up, and do not walk in front of people praying.'];
export const INFO = {
  kande: { si: 'කන්දේ විහාරය', en: 'Kande Viharaya', look: 'photo', a: ['1734 දී ආරම්භ වූ පන්සලක්. අඩි 160ක් උස හිඳි බුදු පිළිමය, අවුරුදු 300කට වඩා පැරණි බෝධිය, අටැස් වහලක් යට දාගැබ සහ බිතුසිතුවම් පිරි පිළිම ගෙය මෙතන තියෙනවා.', 'Founded in 1734. See the 160 ft (48.8 m) seated Buddha, the Bo tree said to be over 300 years old, the stupa inside its eight-sided shelter, and the painted image house.'], tip: SHOES },
  bheema: { si: 'භීමතිත්ථ විහාරය · ගඟ අයිනේ බුදු පිළිමය', en: 'Bheemathiththa Viharaya, river Buddha', look: 'photo', a: ['බෙන්තොට ගඟ උඩ මණ්ඩපයක ඉඳගෙන ඉන්න ඇත්දළ පාට බුදු පිළිමය. පාලම දිගේ පයින් ගිහින් බලන්න.', 'An ivory-coloured Buddha on a pavilion over the Bentota river. Walk out along the footbridge.'], tip: SHOES },
  galapatha: { si: 'ගලපාත රජමහා විහාරය', en: 'Galapatha Raja Maha Viharaya', look: 'photo', a: ['බෙන්තොට පැරණි රජමහා විහාරයක්. නාරිලතා කැටයම් තියෙන තනි ගලෙන් කළ දොරටුව සහ ගල් තලාව උඩ දාගැබ විශේෂයි.', 'An old royal temple in Bentota, known for its carved stone doorway with Nari Latha vines and a stupa standing on bare rock.'], tip: SHOES },
  grand: { si: 'මුහියද්දීන් මස්ජිදය · පෙරිය පල්ලි', en: 'Grand Mosque (Muhaiyideen Masjid), Dharga Town', look: 'photo', a: ['දර්ගා නගරයේ පරණම පල්ලිය, "පෙරිය පල්ලි" කියලත් කියනවා. දැන් තියෙන ගොඩනැගිල්ල 1972 සිට 1974 දක්වා හැදුවේ. වම් පැත්තේ මුඅය්යිදුල් ඉස්ලාම් අරාබි විද්‍යාලය තියෙනවා.', 'The oldest mosque of Dharga Town, also called Periyapalli. The present building dates from 1972 to 1974. The Muaiyidul Islam Arabic College stands on its left.'], tip: MOSQ },
  meera: { si: 'මීරා ජුම්ආ මස්ජිදය · තෙරුවු පල්ලි', en: 'Meera Jummah Masjid (Theruwuppalli), Dharga Town', look: 'photo', a: ['සාවියා පාරේ පල්ලිය. ස්ථිර ගොඩනැගිල්ල 1819 දී පටන් අරන් 1850 දී ඉවර කළා. 2001 සිට 2003 දක්වා අලුතෙන් හැදුවත්, අවුරුදු සිය ගණනක් පරණ දොරවල් තියාගත්තා.', 'The mosque on Zaviya Road. A permanent building was begun in 1819 and finished in 1850. It was rebuilt from 2001 to 2003, keeping doors and frames that are centuries old.'], tip: MOSQ },
  aalim: { si: 'ආලිම් සාහිබ් තක්කියාව · ඔරලෝසු කුලුන', en: 'Aalim Sahib Thakkiya and clock tower, Main Street', look: 'photo', a: ['අවුරුදු 200ක් විතර පරණයි. අෂ්-ෂෙයික් හසන් ඉබ්නු උස්මානුල් මක්දූමි (ආලිම් සාහිබ්) තුමා මෙතන භූමදාන කරලා තියෙනවා. දර්ගා නගරයට නම ලැබුණේ මේ දර්ගාව නිසා.', 'About 200 years old. Ash-Sheikh Hasan ibn Usmanul Makdhoomi, known as Aalim Sahib, is buried here. Dharga Town takes its name from this shrine.'], tip: MOSQ },
  seenawatta: { si: 'අල් හිල්රියා ජුම්ආ මස්ජිදය · සීනවත්ත', en: 'Al-Hilriya Jumma Masjid, Seenawatta', look: 'style', a: ['ලංකාවේ පරණම පල්ලිවලින් එකක් කියලා සඳහන් වෙනවා. දෙමහල් අලුත් ගොඩනැගිල්ල 2012 දී විවෘත කළා, දහසක් විතර අයට ඉඩ තියෙනවා.', 'Said to be among the oldest mosques in Sri Lanka. The new two-storey building opened in 2012 and holds about a thousand people.'], tip: MOSQ },
  abrar: { si: 'මස්ජිදුල් අබ්රාර් · බේරුවල', en: 'Masjid Al Abrar, Beruwala', look: 'photo', a: ['බේරුවල වරාය ළඟ, පොකුණක් අයිනේ තියෙන පල්ලිය. ලංකාවේ පළමු පල්ලිය කියලත් කියනවා. රතු සුදු ඉරි දෝම සහ උස මිනාරය බලන්න.', 'The mosque beside a pond near Beruwala harbour, often called the first mosque in Sri Lanka. Look for the red and white striped dome and the tall minaret.'], tip: MOSQ },
  yaseer: { si: 'යසීර් අරෆාත් ජුම්ආ මස්ජිදය', en: 'Yaseer Arafath Jumma Masjid, Beruwala', look: 'style', a: ['බේරුවල මරදාන පාර ළඟ පල්ලියක්.', 'A mosque near Maradana Road, Beruwala.'], tip: MOSQ },
  furkhan: { si: 'මස්ජිදුල් ෆුර්කාන්', en: 'Masjidul Furkhan, Maradana Road', look: 'style', a: ['බේරුවල මරදාන පාරේ පල්ලියක්.', 'A mosque on Maradana Road, Beruwala.'], tip: MOSQ },
  musthafa: { si: 'අෂ්-ෂෙයික් මුස්තෆා ජුම්ආ මස්ජිදය', en: 'Ash-Sheikh Musthafa Jumuah Masjid, Beruwala', look: 'style', a: ['බේරුවල ජුම්ආ පල්ලියක්. තැන හොයාගත්තේ විවෘත සිතියම් දත්තවලින්.', 'A Friday mosque in Beruwala, placed from open map data.'], tip: MOSQ },
  hajiar: { si: 'හජියාර් අප්පා තක්කියාව', en: 'Hajiar Appa Thakkiya, Beruwala', look: 'style', a: ['බේරුවල පරණ පාර ළඟ තක්කියාවක්. තැන හොයාගත්තේ විවෘත සිතියම් දත්තවලින්.', 'A thakkiya near Old Road, Beruwala, placed from open map data.'], tip: MOSQ },
  mosque2: { si: 'පල්ලිය · A.R. මාවත', en: 'Mosque on A.R. Mawatha, Dharga Town', look: 'style', a: ['සිතියමේ මේ ගොඩනැගිල්ල පල්ලියක් කියලා සඳහන්, ඒත් නම නෑ.', 'The map marks this building as a mosque but gives no name.'], tip: MOSQ },
  rahman: { si: 'මස්ජිදුර් රහ්මාන්', en: 'Masjidur Rahman, Zavia Lane', look: 'none', a: ['පල්ලිය තියෙන්නේ මේ හරියේ. හරියටම කොයි ගොඩනැගිල්ලද කියලා දත්තවල නෑ, ඒ නිසා මොඩල් එකක් දැම්මේ නෑ.', 'The mosque is around here. The data does not say which building it is, so none has been modelled.'] },
  church: { si: 'ශුද්ධ වූ ජපමාල මාතා දේවස්ථානය', en: 'Our Lady of Holy Rosary Church', look: 'style', a: ['අලුත්ගම කතෝලික පල්ලිය. ඇතුළේ බංකු, අල්තාරය සහ පාට වීදුරු ජනේල; එළියේ දේව මාතා ගුහාව.', 'The Catholic church of Aluthgama: pews, altar and coloured windows inside, a grotto of Our Lady outside.'], tip: ['නිහඬව ඇතුළු වෙන්න. හිස්වැසුම් ගලවන්න.', 'Enter quietly and take off your hat.'] },
  kovil: { si: 'මහා භද්‍රකාලි දේවාලය', en: 'Maha Badhra Kali Dewalaya', look: 'style', a: ['පාට පාට ගෝපුරය සහ කණු සහිත මණ්ඩපය පහු කරලා මැද කාමරයට යන්න පුළුවන්.', 'Pass under the painted gopuram and through the pillared hall to the shrine.'], tip: ['පාවහන් ගලවලා ඇතුළු වෙන්න.', 'Take off your shoes before going in.'] },
  walukarama: { si: 'වාලුකාරාමය', en: 'Walukarama Temple', look: 'style', a: ['මුහුද පැත්තේ පුංචි පන්සලක්.', 'A small temple on the seaward side of town.'], tip: SHOES },
  wanawasa: { si: 'වනවාස විහාරය', en: 'Wanawasa Viharaya', look: 'style', a: ['නගරයෙන් නැගෙනහිර පැත්තේ පන්සලක්.', 'A temple east of the town.'], tip: SHOES },
  benvehera: { si: 'බෙන්වෙහෙර රජමහා විහාරය', en: 'Benvehera Raja Maha Viharaya', look: 'style', a: ['බෙන්තොට පැත්තේ රජමහා විහාරයක්.', 'A royal temple on the Bentota side of the river.'], tip: SHOES },
  station: { si: 'අලුත්ගම දුම්රිය ස්ථානය', en: 'Aluthgama Railway Station', look: 'style', a: ['වෙරළ දුම්රිය මාර්ගයේ ප්‍රධාන නැවතුමක්. නිල් කෝච්චිය එනකම් ඉන්න.', 'A main stop on the Coast Line. Wait for the blue train.'] },
  bentotast: { si: 'බෙන්තොට දුම්රිය ස්ථානය', en: 'Bentota Railway Station', look: 'style', a: ['පාලමෙන් එහා, බෙන්තොට වෙරළ ළඟ ස්ථානය.', 'Across the bridge, close to Bentota beach.'] },
  gangarama: { si: 'ශ්‍රී ගංගාරාම පුරාණ මහා විහාරය', en: 'Sri Gangarama Purana Maha Viharaya, Moragalla', look: 'style', a: ['මොරගල්ල පැත්තේ, ගාලු පාරෙන් ඇතුළට තියෙන පැරණි විහාරයක්.', 'An old temple inland from Galle Road at Moragalla.'], tip: SHOES },
  buddhasiri: { si: 'ශ්‍රී බුද්ධසිරි මහා විහාරය', en: 'Sri Buddhasiri Maha Viharaya, Moragalla', look: 'style', a: ['මරදාන පාරයි ගාලු පාරයි අතර තියෙන පන්සල.', 'The temple between Maradana Road and Galle Road.'], tip: SHOES },
  welepansala: { si: 'වෙලේ පන්සල', en: 'Wele Pansala', look: 'style', a: ['කන්දේ විහාර පාර පැත්තේ පන්සලක්.', 'A temple on the Kande Vihara Road side.'], tip: SHOES },
  sumanarama: { si: 'සිරි සුමනාරාමය', en: 'Siri Sumanarama Temple, Bentota', look: 'style', a: ['සිරි සුමනාරාම මාවතේ පන්සල.', 'The temple on Siri Sumanarama Mawatha.'], tip: SHOES },
  welfare: { si: 'බෙන්තොට බෞද්ධ සුභසාධක මධ්‍යස්ථානය', en: 'Bentota Buddhist Welfare Center', look: 'style', a: ['බෙන්තොට බීච් පාර ළඟ.', 'Near Beach Road, Bentota.'], tip: SHOES },
  jeelani: { si: 'පන්සල · ජීලානි පාර', en: 'Temple, near Jeelani Road', look: 'style', a: ['සිතියමේ පන්සලක් කියලා සඳහන්, ඒත් නම නෑ. නම දන්නවා නම් කියන්න.', 'The map marks a Buddhist temple here but gives no name.'], tip: SHOES },
  galleroad: { si: 'පන්සල · ගාලු පාර', en: 'Temple, Galle Road near Kaluwamodara', look: 'style', a: ['සිතියමේ පන්සලක් කියලා සඳහන්, ඒත් නම නෑ. නම දන්නවා නම් කියන්න.', 'The map marks a Buddhist temple here but gives no name.'], tip: SHOES },
  kalawila: { si: 'පන්සල · ෆාතා හජියාර් මාවත', en: 'Temple, Fatha Hajiar Mawatha', look: 'style', a: ['සිතියමේ පන්සලක් කියලා සඳහන්, ඒත් නම නෑ. නම දන්නවා නම් කියන්න.', 'The map marks a Buddhist temple here but gives no name.'], tip: SHOES },
  padagoda: { si: 'පන්සල · පාදගොඩ පැත්ත', en: 'Temple, inland from Moragalla', look: 'style', a: ['සිතියමේ පන්සලක් කියලා සඳහන්, ඒත් නම නෑ. නම දන්නවා නම් කියන්න.', 'The map marks a Buddhist temple here but gives no name.'], tip: SHOES },
  bentotasouth: { si: 'පන්සල · නිලීස්ගෙවත්ත පාර', en: 'Temple, Nileesgewatta Road, Bentota', look: 'style', a: ['සිතියමේ පන්සලක් කියලා සඳහන්, ඒත් නම නෑ. නම දන්නවා නම් කියන්න.', 'The map marks a Buddhist temple here but gives no name.'], tip: SHOES },
  matugama: { si: 'පන්සල · මතුගම පාර', en: 'Temple, Matugama Road', look: 'style', a: ['සිතියමේ පන්සලක් කියලා සඳහන්, ඒත් නම නෑ. නම දන්නවා නම් කියන්න.', 'The map marks a Buddhist temple here but gives no name.'], tip: SHOES },
  shrine1: { si: 'බුදු මැදුර · අලුත්ගම හන්දිය', en: 'Roadside Buddha shrine, Aluthgama junction', look: 'style', a: ['පාර අයිනේ පුංචි බුදු මැදුරක්.', 'A small roadside Buddha shrine.'] },
  shrine2: { si: 'බුදු මැදුර · ඇල්පිටිය පාර', en: 'Roadside Buddha shrine, Elpitiya Road', look: 'style', a: ['පාර අයිනේ පුංචි බුදු මැදුරක්.', 'A small roadside Buddha shrine.'] },
  shrine3: { si: 'බුදු මැදුර · වෙරළ', en: 'Roadside Buddha shrine, by the shore', look: 'style', a: ['පාර අයිනේ පුංචි බුදු මැදුරක්.', 'A small roadside Buddha shrine.'] },
  shrine4: { si: 'බුදු මැදුර · වෙරළ', en: 'Roadside Buddha shrine, by the shore', look: 'style', a: ['පාර අයිනේ පුංචි බුදු මැදුරක්.', 'A small roadside Buddha shrine.'] },
  market: { si: 'අලුත්ගම මාළු වෙළඳපොළ', en: 'Aluthgama Fish Market', look: 'photo', a: ['ගාලු පාර අයිනේ, සිතියමේ තියෙන හරි තැනම. සඳුදාට අලුත්ගම පොළ හරිම සෙනඟයි.', 'Beside Galle Road, on its mapped position. Monday is the busy market day in Aluthgama.'] },
  complex: { si: 'පොදු වෙළඳ සංකීර්ණය', en: 'Public Shopping Complex, Aluthgama', look: 'photo', a: ['ගාලු පාර අයිනේ දිග දෙමහල් කඩ පේළිය.', 'The long two-storey row of shops on Galle Road.'] },
  cinema: { si: 'නිව් ලිබර්ටි සිනමා ශාලාව', en: 'New Liberty cinema, Mathugama Road', look: 'photo', a: ['මතුගම පාරේ රතු සහ කහ පාට සිනමා ශාලාව. ඉස්සරහ එළවළු විකුණනවා.', 'The red and yellow cinema on Mathugama Road, with vegetable sellers in front.'] },
  singharaja: { si: 'සිංහරාජ බේකරිය සහ ආපනශාලාව', en: 'Singharaja Bakery & Restaurant', look: 'photo', a: ['ගාලු පාරේ කළුවාමෝදර පැත්තේ, සිංහයාගේ චිත්‍රයක් තියෙන කෑම කඩේ.', 'The restaurant on Galle Road at Kaluwamodara with a lion painted on its gable.'] },
  zahira: { si: 'සහිරා විද්‍යාලය', en: 'Zahira College, Dharga Town', look: 'photo', a: ['1954 දී හදපු ප්‍රධාන ගොඩනැගිල්ල: තට්ටු දෙකේම ආරුක්කු පේළි සහ ඉස්සරහ ක්‍රීඩා පිටිය.', 'The main block of 1954: arcades on both floors, with the playing field in front.'] },
  slbuild: { si: 'SL Build LK 3D Printing', en: '3D printing shop, near Galle Road', look: 'map', a: ['ගාලු පාරෙන් මීටර් 60ක් විතර ඇතුළට තියෙන 3D printing කඩේ.', 'The 3D printing shop, about 60 m in from Galle Road.'] },
  busstand: { si: 'අලුත්ගම මධ්‍යම බස් නැවතුම්පළ', en: 'Aluthgama Central Bus Stand', look: 'style', a: ['ගාලු පාර අයිනේ, දුම්රිය ස්ථානය ළඟ.', 'On Galle Road, close to the railway station.'] } };
export const KIND = { buddhist: ['පන්සල', '#f2a71b'], muslim: ['මුස්ලිම් පල්ලිය', '#1f9a5b'], christian: ['ක්‍රිස්තියානි පල්ලිය', '#3f7fd0'], hindu: ['කෝවිල', '#d8452e'], place: ['නගරය', '#8a6a55'], own: ['3D Printing', '#7b2fd0'] };
export const TALK = {
  monk: [['තෙරුවන් සරණයි! පන්සලට ආපු එක හොඳයි. හිමින් වැඳලා, බෝධිය ළඟින් වාඩි වෙලා ඉන්න.', 'Blessings of the Triple Gem. Good that you came. Worship calmly, then sit a while near the Bo tree.'], ['බිතුසිතුවම්වල තියෙන්නේ ජාතක කතා. හැම එකකම පාඩමක් තියෙනවා.', 'The wall paintings tell the Jataka stories. Each one has a lesson.']],
  flower: [['මල් වට්ටියක් ගන්න! නෙළුම්, අරලිය, සමන් පිච්ච, හැම එකක්ම අද උදේ කඩපුවා.', 'Take a tray of flowers! Lotus, frangipani, jasmine, all picked this morning.']],
  mosque: [['අස්සලාමු අලෛකුම්! පාවහන් එළියේ තියලා ඇතුළට එන්න.', 'Assalamu alaikum! Leave your shoes outside and come in.'], ['සිකුරාදා දවල්ට තමයි වැඩියෙන්ම සෙනඟ එන්නේ.', 'Friday midday is when most people come.']],
  church: [['සාදරයෙන් පිළිගන්නවා! ඉරිදා පූජාවට පල්ලිය පිරෙනවා.', 'You are welcome! The church is full for Sunday Mass.']],
  kovil: [['වනක්කම්! පූජාව වෙලාවට සීනුව ගහන සද්දේ ඈතටත් ඇහෙනවා.', 'Vanakkam! At pooja time you can hear the bell from far away.']],
  market: [['අද ගොඩබාපු මාළු! බලන්න කො, ඇස් තාම දිලිසෙනවා.', 'Fish landed today! Look, the eyes are still shining.'], ['අන්නාසි, කෙසෙල්, පැපොල්, ඔක්කොම මේ පැත්තේ ඒවා.', 'Pineapple, bananas, papaya, all grown around here.']],
  any: [['ආයුබෝවන්! අද හරිම රස්නෙයි. තැඹිලි ගෙඩියක් බීලා යන්න.', 'Ayubowan! It is so hot today. Have a king coconut before you go.'], ['පාලමෙන් එහා බෙන්තොට. ගාලු පාර දිගේ කෙළින්ම යන්න.', 'Bentota is across the bridge. Just go straight along Galle Road.'], ['කන්දේ විහාරයේ ලොකු බුදු පිළිමය බැලුවද? ඈතටම පේනවා.', 'Have you seen the big Buddha at Kande Viharaya? You can see it from far away.'], ['සඳුදාට පොළ දවස. පාරවල් හරිම සෙනඟයි.', 'Monday is market day. The roads get very crowded.'], ['හවසට වෙරළට යන්න. ඉර බහින එක ලස්සනයි.', 'Go to the beach in the evening. The sunset is beautiful.'], ['බෙන්තොට ගඟේ බෝට්ටු ගමන් යන්න පුළුවන්. කඩොලාන දැකලා තියෙනවද?', 'You can take boat trips on the Bentota river. Have you seen the mangroves?'], ['පරිස්සමින් යන්න! මේ පාරේ බස් වේගෙන් එනවා.', 'Go carefully! The buses come fast on this road.']] };
// Recorded voices: OpenSLR 30 (Sinhala TTS data), CC BY-SA 4.0. m = there is also a lower-pitched version for men.
export const CLIPS = `2241_2169117644*මෙතන ඉදලා මේ පාර කොටස ගැනත් පොඩි හැදින්වීමක් දෙන්නම්කො
2241_7437300865 යන ගමන් මඟ ගැනත් පොඩ්ඩක් කියන්න පුළුවන්ද
2241_3203593051 බලමු නේද අපේ වීරයාගේ වැඩ කිඩ කොහොමද කියලා
2241_9472922689 ඊළගට කොටස මම අරන් එන්නම් පුළුවන් ඉක්මනින්
2241_3396572759 මෙම චාරිකාව පුරාවට අප හා රැඳුණු ඔබට බොහොම ස්තුතියි
2282_0807739690*යන ගමන් පොඩි අදහසකුත් ඔය පහළින් දාගෙන යන්න
2282_8726828333 ඔය සැලඩ් එක හදන්නකෝ මම ඔයාට කිරි එක හදනකන්
2282_2885408035 කෑම ජාති දැකල පොඩ්ඩක් විතර කේන්ති ගිහින් වගේ
2282_1519089911 කවුරුන්ද කියලා නම් වශයෙන් කියන්න පුළුවන්ද
4191_0167362579 ආයෙත් මේ වගේ ගමනක් ඉක්මනින් යන්න ලැබේවා කියල පතනවා
4191_5979446614*මෙතන ඉඳන් ගමන යන්න පුළුවන් උස වාහනයක විතරයි
4191_7529260011*අළුත් පාර ගියත් පරණ පාර දෙකම යන්නෙ එකම තැනට
4499_4934980840 යන ගමන් මග ගැනත් පොඩ්ඩක් කියන්න පුළුවන්ද
4499_5258086233*ස්තුතියි ඔන්න ඉතින් හැමදාමත් මම අන්තිමයා
4499_6583661752*යාළුවා අර ඉපැරණි පුදුම හත ගැනත් ලිපියක් ලියමු නේද
5681_9030548066*ඔයගොල්ලොවත් මේක කියවල මේ ඓතිහාසික තැන බලන්න යන්න
5681_7767142350 මේ වැඩපිළිවෙල දිගටම කරගෙන යන්න හිතෙන්නෙ නැහැ
5681_6704020824 මෙම චාරිකාවෙහි මීළඟ දින සටහනෙන් ඒ ගැන කියන්නම්
6314_4090790944*ඉස්සරනම් දකින දකින විච්චූරණ කෑම ජාති කනවා
6314_9549392018 හැමදාම වොල්පේපර් එක දහ පහලොස් පාරක් මාරු කලා
6314_5194487724 මොකද අපි කවුරුත් පරිපූර්ණ මිනිසුන් නෙමෙයි
3688_4290681395*මෙතන ඉදන් බලමු අද කථාවේ මොකද වෙන්නේ කියලා
3688_2941453008 මේකෙත් ගිය පාර එකේ හිටපු නළු නිළියෝ ගොඩක්ම ඉන්නවා
3688_8575476426 මීට වැඩ වටිනා උපදෙස් දුන්න මිනිස්සු ලංකාවේ ඉඳලම නැද්ද
7183_0164870955*ඉස්සර ගමන් බිමන් ගියේ පයින් නැත්නම් කරත්තයෙන්
7183_8606783045 ඉඳිආප්ප දුසිම් දෙකක් කියන්නෙ ගෑවෙන්නවත් මදි
9228_0822363844 අවසාන වශයෙන් වැඩේට බොහොම ස්තුතියි කිව්වා`.split('\n').map(l => ({ id: l.slice(0, 15), m: l[15] === '*', t: l.slice(16) }));
export const GREET = ['2241_2169117644', '4191_5979446614', '4191_7529260011', '5681_9030548066', '3688_4290681395', '7183_0164870955', '4499_4934980840', '2241_7437300865', '4191_0167362579'];
