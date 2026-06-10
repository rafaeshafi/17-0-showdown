// Real stats lookup. Key: "PlayerName|TeamName|Era". Best season in that era.
export const PLAYER_STATS = {

  // New England Patriots
  "Tom Brady|New England Patriots|2010s-era":            [{l:'YDS',v:4770},{l:'TD',v:36},{l:'INT',v:7},{l:'RTG',v:102.2}],
  "Rob Gronkowski|New England Patriots|2010s-era":       [{l:'REC',v:90},{l:'YDS',v:1327},{l:'TD',v:17}],
  "Wes Welker|New England Patriots|2010s-era":           [{l:'REC',v:122},{l:'YDS',v:1569},{l:'TD',v:9}],
  "Julian Edelman|New England Patriots|2010s-era":       [{l:'REC',v:105},{l:'YDS',v:1056},{l:'TD',v:6}],
  "Danny Amendola|New England Patriots|2010s-era":       [{l:'REC',v:61},{l:'YDS',v:659},{l:'TD',v:2}],
  "LeGarrette Blount|New England Patriots|2010s-era":    [{l:'CAR',v:299},{l:'YDS',v:1161},{l:'TD',v:18},{l:'AVG',v:3.9}],
  "James White|New England Patriots|2010s-era":          [{l:'CAR',v:94},{l:'YDS',v:425},{l:'TD',v:5},{l:'AVG',v:4.5}],
  "Aaron Hernandez|New England Patriots|2010s-era":      [{l:'REC',v:45},{l:'YDS',v:563},{l:'TD',v:7}],

  // Buffalo Bills
  "LeSean McCoy|Buffalo Bills|2010s-era":                [{l:'CAR',v:234},{l:'YDS',v:1267},{l:'TD',v:13},{l:'AVG',v:5.4}],
  "Tyrod Taylor|Buffalo Bills|2010s-era":                [{l:'YDS',v:3035},{l:'TD',v:20},{l:'INT',v:6},{l:'RTG',v:99.4}],
  "Sammy Watkins|Buffalo Bills|2010s-era":               [{l:'REC',v:65},{l:'YDS',v:982},{l:'TD',v:6}],
  "C.J. Spiller|Buffalo Bills|2010s-era":                [{l:'CAR',v:207},{l:'YDS',v:1244},{l:'TD',v:6},{l:'AVG',v:6.0}],

  // Miami Dolphins
  "Ryan Tannehill|Miami Dolphins|2010s-era":             [{l:'YDS',v:4208},{l:'TD',v:24},{l:'INT',v:12},{l:'RTG',v:88.7}],
  "Jarvis Landry|Miami Dolphins|2010s-era":              [{l:'REC',v:112},{l:'YDS',v:987},{l:'TD',v:9}],
  "Jay Ajayi|Miami Dolphins|2010s-era":                  [{l:'CAR',v:304},{l:'YDS',v:1272},{l:'TD',v:8},{l:'AVG',v:4.2}],
  "Brandon Marshall|Miami Dolphins|2010s-era":           [{l:'REC',v:81},{l:'YDS',v:1214},{l:'TD',v:6}],
  "Lamar Miller|Miami Dolphins|2010s-era":               [{l:'CAR',v:194},{l:'YDS',v:872},{l:'TD',v:8},{l:'AVG',v:4.5}],
  "Mike Gesicki|Miami Dolphins|2010s-era":               [{l:'REC',v:53},{l:'YDS',v:570},{l:'TD',v:6}],
  "DeVante Parker|Miami Dolphins|2010s-era":             [{l:'REC',v:72},{l:'YDS',v:1202},{l:'TD',v:9}],

  // New York Jets
  "Brandon Marshall|New York Jets|2010s-era":            [{l:'REC',v:109},{l:'YDS',v:1502},{l:'TD',v:14}],
  "Eric Decker|New York Jets|2010s-era":                 [{l:'REC',v:80},{l:'YDS',v:1027},{l:'TD',v:12}],
  "Bilal Powell|New York Jets|2010s-era":                [{l:'CAR',v:178},{l:'YDS',v:772},{l:'TD',v:4},{l:'AVG',v:4.3}],
  "Ryan Fitzpatrick|New York Jets|2010s-era":            [{l:'YDS',v:3905},{l:'TD',v:31},{l:'INT',v:15},{l:'RTG',v:88.0}],
  "Isaiah Crowell|New York Jets|2010s-era":              [{l:'CAR',v:188},{l:'YDS',v:685},{l:'TD',v:6},{l:'AVG',v:3.6}],
  "Robby Anderson|New York Jets|2010s-era":              [{l:'REC',v:63},{l:'YDS',v:752},{l:'TD',v:3}],
  "Quincy Enunwa|New York Jets|2010s-era":               [{l:'REC',v:58},{l:'YDS',v:857},{l:'TD',v:6}],

  // Baltimore Ravens
  "Joe Flacco|Baltimore Ravens|2010s-era":               [{l:'YDS',v:3986},{l:'TD',v:27},{l:'INT',v:12},{l:'RTG',v:93.2}],
  "Ray Rice|Baltimore Ravens|2010s-era":                 [{l:'CAR',v:290},{l:'YDS',v:1364},{l:'TD',v:12},{l:'AVG',v:4.7}],
  "Anquan Boldin|Baltimore Ravens|2010s-era":            [{l:'REC',v:65},{l:'YDS',v:921},{l:'TD',v:4}],
  "Mark Andrews|Baltimore Ravens|2010s-era":             [{l:'REC',v:64},{l:'YDS',v:852},{l:'TD',v:10}],
  "Torrey Smith|Baltimore Ravens|2010s-era":             [{l:'REC',v:65},{l:'YDS',v:1128},{l:'TD',v:4}],
  "Terrance West|Baltimore Ravens|2010s-era":            [{l:'CAR',v:193},{l:'YDS',v:774},{l:'TD',v:5},{l:'AVG',v:4.0}],

  // Pittsburgh Steelers
  "Ben Roethlisberger|Pittsburgh Steelers|2010s-era":    [{l:'YDS',v:5129},{l:'TD',v:34},{l:'INT',v:16},{l:'RTG',v:96.5}],
  "Antonio Brown|Pittsburgh Steelers|2010s-era":         [{l:'REC',v:136},{l:'YDS',v:1834},{l:'TD',v:10}],
  "Le'Veon Bell|Pittsburgh Steelers|2010s-era":          [{l:'CAR',v:321},{l:'YDS',v:1291},{l:'TD',v:9},{l:'AVG',v:4.0}],
  "JuJu Smith-Schuster|Pittsburgh Steelers|2010s-era":   [{l:'REC',v:111},{l:'YDS',v:1426},{l:'TD',v:7}],
  "Heath Miller|Pittsburgh Steelers|2010s-era":          [{l:'REC',v:58},{l:'YDS',v:769},{l:'TD',v:6}],
  "James Conner|Pittsburgh Steelers|2010s-era":          [{l:'CAR',v:215},{l:'YDS',v:973},{l:'TD',v:12},{l:'AVG',v:4.5}],

  // Cleveland Browns
  "Josh Gordon|Cleveland Browns|2010s-era":              [{l:'REC',v:87},{l:'YDS',v:1646},{l:'TD',v:9}],
  "Odell Beckham Jr.|Cleveland Browns|2010s-era":        [{l:'REC',v:74},{l:'YDS',v:1035},{l:'TD',v:4}],
  "Nick Chubb|Cleveland Browns|2010s-era":               [{l:'CAR',v:298},{l:'YDS',v:1494},{l:'TD',v:8},{l:'AVG',v:5.0}],
  "Baker Mayfield|Cleveland Browns|2010s-era":           [{l:'YDS',v:3725},{l:'TD',v:27},{l:'INT',v:14},{l:'RTG',v:93.7}],
  "Jarvis Landry|Cleveland Browns|2010s-era":            [{l:'REC',v:81},{l:'YDS',v:976},{l:'TD',v:4}],
  "Kareem Hunt|Cleveland Browns|2010s-era":              [{l:'CAR',v:198},{l:'YDS',v:841},{l:'TD',v:6},{l:'AVG',v:4.2}],
  "Jordan Cameron|Cleveland Browns|2010s-era":           [{l:'REC',v:80},{l:'YDS',v:917},{l:'TD',v:7}],

  // Cincinnati Bengals
  "A.J. Green|Cincinnati Bengals|2010s-era":             [{l:'REC',v:97},{l:'YDS',v:1350},{l:'TD',v:11}],
  "Andy Dalton|Cincinnati Bengals|2010s-era":            [{l:'YDS',v:4293},{l:'TD',v:33},{l:'INT',v:20},{l:'RTG',v:90.0}],
  "Tyler Eifert|Cincinnati Bengals|2010s-era":           [{l:'REC',v:52},{l:'YDS',v:615},{l:'TD',v:13}],
  "Joe Mixon|Cincinnati Bengals|2010s-era":              [{l:'CAR',v:237},{l:'YDS',v:1168},{l:'TD',v:8},{l:'AVG',v:4.9}],
  "Giovani Bernard|Cincinnati Bengals|2010s-era":        [{l:'CAR',v:170},{l:'YDS',v:680},{l:'TD',v:5},{l:'AVG',v:4.0}],
  "C.J. Uzomah|Cincinnati Bengals|2010s-era":            [{l:'REC',v:56},{l:'YDS',v:628},{l:'TD',v:4}],

  // Indianapolis Colts
  "Andrew Luck|Indianapolis Colts|2010s-era":            [{l:'YDS',v:4761},{l:'TD',v:40},{l:'INT',v:16},{l:'RTG',v:96.5}],
  "T.Y. Hilton|Indianapolis Colts|2010s-era":            [{l:'REC',v:91},{l:'YDS',v:1448},{l:'TD',v:6}],
  "Reggie Wayne|Indianapolis Colts|2010s-era":           [{l:'REC',v:106},{l:'YDS',v:1355},{l:'TD',v:5}],
  "Frank Gore|Indianapolis Colts|2010s-era":             [{l:'CAR',v:260},{l:'YDS',v:967},{l:'TD',v:6},{l:'AVG',v:3.7}],
  "Jack Doyle|Indianapolis Colts|2010s-era":             [{l:'REC',v:80},{l:'YDS',v:690},{l:'TD',v:4}],
  "Marlon Mack|Indianapolis Colts|2010s-era":            [{l:'CAR',v:247},{l:'YDS',v:1091},{l:'TD',v:8},{l:'AVG',v:4.4}],
  "Dwayne Allen|Indianapolis Colts|2010s-era":           [{l:'REC',v:45},{l:'YDS',v:464},{l:'TD',v:8}],

  // Houston Texans
  "Deshaun Watson|Houston Texans|2010s-era":             [{l:'YDS',v:4165},{l:'TD',v:26},{l:'INT',v:9},{l:'RTG',v:103.1}],
  "DeAndre Hopkins|Houston Texans|2010s-era":            [{l:'REC',v:115},{l:'YDS',v:1572},{l:'TD',v:11}],
  "Arian Foster|Houston Texans|2010s-era":               [{l:'CAR',v:327},{l:'YDS',v:1616},{l:'TD',v:16},{l:'AVG',v:4.9}],
  "Andre Johnson|Houston Texans|2010s-era":              [{l:'REC',v:112},{l:'YDS',v:1598},{l:'TD',v:4}],
  "Lamar Miller|Houston Texans|2010s-era":               [{l:'CAR',v:268},{l:'YDS',v:1073},{l:'TD',v:5},{l:'AVG',v:4.0}],
  "Owen Daniels|Houston Texans|2010s-era":               [{l:'REC',v:46},{l:'YDS',v:481},{l:'TD',v:5}],

  // Jacksonville Jaguars
  "Maurice Jones-Drew|Jacksonville Jaguars|2010s-era":   [{l:'CAR',v:343},{l:'YDS',v:1606},{l:'TD',v:8},{l:'AVG',v:4.7}],
  "Leonard Fournette|Jacksonville Jaguars|2010s-era":    [{l:'CAR',v:268},{l:'YDS',v:1040},{l:'TD',v:9},{l:'AVG',v:3.9}],
  "Allen Robinson|Jacksonville Jaguars|2010s-era":       [{l:'REC',v:80},{l:'YDS',v:1400},{l:'TD',v:14}],
  "DJ Chark|Jacksonville Jaguars|2010s-era":             [{l:'REC',v:73},{l:'YDS',v:1008},{l:'TD',v:8}],
  "Marcedes Lewis|Jacksonville Jaguars|2010s-era":       [{l:'REC',v:56},{l:'YDS',v:700},{l:'TD',v:7}],

  // Tennessee Titans
  "Derrick Henry|Tennessee Titans|2010s-era":            [{l:'CAR',v:303},{l:'YDS',v:1540},{l:'TD',v:16},{l:'AVG',v:5.1}],
  "Marcus Mariota|Tennessee Titans|2010s-era":           [{l:'YDS',v:3426},{l:'TD',v:26},{l:'INT',v:9},{l:'RTG',v:95.6}],
  "Chris Johnson|Tennessee Titans|2010s-era":            [{l:'CAR',v:316},{l:'YDS',v:1364},{l:'TD',v:11},{l:'AVG',v:4.3}],
  "Delanie Walker|Tennessee Titans|2010s-era":           [{l:'REC',v:94},{l:'YDS',v:1088},{l:'TD',v:6}],
  "Corey Davis|Tennessee Titans|2010s-era":              [{l:'REC',v:65},{l:'YDS',v:891},{l:'TD',v:4}],
  "Jonnu Smith|Tennessee Titans|2010s-era":              [{l:'REC',v:41},{l:'YDS',v:448},{l:'TD',v:8}],

  // Kansas City Chiefs
  "Patrick Mahomes|Kansas City Chiefs|2010s-era":        [{l:'YDS',v:5097},{l:'TD',v:50},{l:'INT',v:12},{l:'RTG',v:113.8}],
  "Travis Kelce|Kansas City Chiefs|2010s-era":           [{l:'REC',v:103},{l:'YDS',v:1336},{l:'TD',v:10}],
  "Tyreek Hill|Kansas City Chiefs|2010s-era":            [{l:'REC',v:87},{l:'YDS',v:1479},{l:'TD',v:12}],
  "Jamaal Charles|Kansas City Chiefs|2010s-era":         [{l:'CAR',v:233},{l:'YDS',v:1509},{l:'TD',v:5},{l:'AVG',v:6.5}],
  "Kareem Hunt|Kansas City Chiefs|2010s-era":            [{l:'CAR',v:272},{l:'YDS',v:1327},{l:'TD',v:8},{l:'AVG',v:4.9}],
  "Alex Smith|Kansas City Chiefs|2010s-era":             [{l:'YDS',v:4042},{l:'TD',v:26},{l:'INT',v:5},{l:'RTG',v:104.7}],
  "Damien Williams|Kansas City Chiefs|2010s-era":        [{l:'CAR',v:111},{l:'YDS',v:498},{l:'TD',v:6},{l:'AVG',v:4.5}],

  // Las Vegas Raiders
  "Derek Carr|Las Vegas Raiders|2010s-era":              [{l:'YDS',v:3987},{l:'TD',v:32},{l:'INT',v:13},{l:'RTG',v:91.1}],
  "Amari Cooper|Las Vegas Raiders|2010s-era":            [{l:'REC',v:83},{l:'YDS',v:1153},{l:'TD',v:5}],
  "Darren McFadden|Las Vegas Raiders|2010s-era":         [{l:'CAR',v:294},{l:'YDS',v:1157},{l:'TD',v:7},{l:'AVG',v:3.9}],
  "Michael Crabtree|Las Vegas Raiders|2010s-era":        [{l:'REC',v:89},{l:'YDS',v:1003},{l:'TD',v:8}],
  "Marshawn Lynch|Las Vegas Raiders|2010s-era":          [{l:'CAR',v:207},{l:'YDS',v:891},{l:'TD',v:7},{l:'AVG',v:4.3}],
  "Jared Cook|Las Vegas Raiders|2010s-era":              [{l:'REC',v:68},{l:'YDS',v:896},{l:'TD',v:6}],

  // Los Angeles Chargers
  "Philip Rivers|Los Angeles Chargers|2010s-era":        [{l:'YDS',v:4308},{l:'TD',v:32},{l:'INT',v:12},{l:'RTG',v:105.5}],
  "Keenan Allen|Los Angeles Chargers|2010s-era":         [{l:'REC',v:102},{l:'YDS',v:1393},{l:'TD',v:6}],
  "Antonio Gates|Los Angeles Chargers|2010s-era":        [{l:'REC',v:77},{l:'YDS',v:872},{l:'TD',v:10}],
  "Melvin Gordon|Los Angeles Chargers|2010s-era":        [{l:'CAR',v:284},{l:'YDS',v:1105},{l:'TD',v:8},{l:'AVG',v:3.9}],
  "Mike Williams|Los Angeles Chargers|2010s-era":        [{l:'REC',v:43},{l:'YDS',v:664},{l:'TD',v:10}],
  "Hunter Henry|Los Angeles Chargers|2010s-era":         [{l:'REC',v:55},{l:'YDS',v:579},{l:'TD',v:3}],
  "Danny Woodhead|Los Angeles Chargers|2010s-era":       [{l:'CAR',v:105},{l:'YDS',v:415},{l:'TD',v:3},{l:'AVG',v:3.9}],

  // Denver Broncos
  "Peyton Manning|Denver Broncos|2010s-era":             [{l:'YDS',v:5477},{l:'TD',v:55},{l:'INT',v:10},{l:'RTG',v:115.1}],
  "Demaryius Thomas|Denver Broncos|2010s-era":           [{l:'REC',v:111},{l:'YDS',v:1619},{l:'TD',v:11}],
  "Emmanuel Sanders|Denver Broncos|2010s-era":           [{l:'REC',v:101},{l:'YDS',v:1404},{l:'TD',v:9}],
  "Julius Thomas|Denver Broncos|2010s-era":              [{l:'REC',v:65},{l:'YDS',v:788},{l:'TD',v:12}],
  "C.J. Anderson|Denver Broncos|2010s-era":              [{l:'CAR',v:167},{l:'YDS',v:849},{l:'TD',v:8},{l:'AVG',v:5.1}],
  "Phillip Lindsay|Denver Broncos|2010s-era":            [{l:'CAR',v:192},{l:'YDS',v:1037},{l:'TD',v:9},{l:'AVG',v:5.4}],
  "Courtland Sutton|Denver Broncos|2010s-era":           [{l:'REC',v:72},{l:'YDS',v:1112},{l:'TD',v:6}],
  "Brock Osweiler|Denver Broncos|2010s-era":             [{l:'YDS',v:2697},{l:'TD',v:10},{l:'INT',v:6},{l:'RTG',v:86.4}],

  // Dallas Cowboys
  "Dez Bryant|Dallas Cowboys|2010s-era":                 [{l:'REC',v:88},{l:'YDS',v:1320},{l:'TD',v:16}],
  "Jason Witten|Dallas Cowboys|2010s-era":               [{l:'REC',v:110},{l:'YDS',v:1039},{l:'TD',v:3}],
  "Ezekiel Elliott|Dallas Cowboys|2010s-era":            [{l:'CAR',v:322},{l:'YDS',v:1631},{l:'TD',v:15},{l:'AVG',v:5.1}],
  "Dak Prescott|Dallas Cowboys|2010s-era":               [{l:'YDS',v:3667},{l:'TD',v:23},{l:'INT',v:4},{l:'RTG',v:104.9}],
  "Tony Romo|Dallas Cowboys|2010s-era":                  [{l:'YDS',v:3705},{l:'TD',v:34},{l:'INT',v:9},{l:'RTG',v:113.2}],
  "Amari Cooper|Dallas Cowboys|2010s-era":               [{l:'REC',v:79},{l:'YDS',v:1189},{l:'TD',v:8}],
  "Cole Beasley|Dallas Cowboys|2010s-era":               [{l:'REC',v:75},{l:'YDS',v:833},{l:'TD',v:5}],
  "Darren McFadden|Dallas Cowboys|2010s-era":            [{l:'CAR',v:239},{l:'YDS',v:1089},{l:'TD',v:3},{l:'AVG',v:4.6}],

  // Philadelphia Eagles
  "Carson Wentz|Philadelphia Eagles|2010s-era":          [{l:'YDS',v:3296},{l:'TD',v:33},{l:'INT',v:7},{l:'RTG',v:101.9}],
  "LeSean McCoy|Philadelphia Eagles|2010s-era":          [{l:'CAR',v:314},{l:'YDS',v:1607},{l:'TD',v:9},{l:'AVG',v:5.1}],
  "Zach Ertz|Philadelphia Eagles|2010s-era":             [{l:'REC',v:116},{l:'YDS',v:1163},{l:'TD',v:8}],
  "DeSean Jackson|Philadelphia Eagles|2010s-era":        [{l:'REC',v:82},{l:'YDS',v:1332},{l:'TD',v:9}],
  "Alshon Jeffery|Philadelphia Eagles|2010s-era":        [{l:'REC',v:57},{l:'YDS',v:789},{l:'TD',v:9}],
  "Nick Foles|Philadelphia Eagles|2010s-era":            [{l:'YDS',v:2891},{l:'TD',v:27},{l:'INT',v:2},{l:'RTG',v:119.2}],
  "Dallas Goedert|Philadelphia Eagles|2010s-era":        [{l:'REC',v:58},{l:'YDS',v:607},{l:'TD',v:5}],
  "Jordan Howard|Philadelphia Eagles|2010s-era":         [{l:'CAR',v:252},{l:'YDS',v:1313},{l:'TD',v:6},{l:'AVG',v:5.2}],

  // New York Giants
  "Odell Beckham Jr.|New York Giants|2010s-era":         [{l:'REC',v:96},{l:'YDS',v:1450},{l:'TD',v:13}],
  "Eli Manning|New York Giants|2010s-era":               [{l:'YDS',v:3948},{l:'TD',v:26},{l:'INT',v:15},{l:'RTG',v:87.2}],
  "Saquon Barkley|New York Giants|2010s-era":            [{l:'CAR',v:261},{l:'YDS',v:1307},{l:'TD',v:11},{l:'AVG',v:5.0}],
  "Victor Cruz|New York Giants|2010s-era":               [{l:'REC',v:82},{l:'YDS',v:1536},{l:'TD',v:9}],
  "Hakeem Nicks|New York Giants|2010s-era":              [{l:'REC',v:79},{l:'YDS',v:1052},{l:'TD',v:11}],
  "Evan Engram|New York Giants|2010s-era":               [{l:'REC',v:45},{l:'YDS',v:577},{l:'TD',v:3}],
  "Ahmad Bradshaw|New York Giants|2010s-era":            [{l:'CAR',v:151},{l:'YDS',v:778},{l:'TD',v:8},{l:'AVG',v:5.1}],

  // Washington Commanders
  "Kirk Cousins|Washington Commanders|2010s-era":        [{l:'YDS',v:4917},{l:'TD',v:25},{l:'INT',v:12},{l:'RTG',v:97.2}],
  "Pierre Garcon|Washington Commanders|2010s-era":       [{l:'REC',v:113},{l:'YDS',v:1346},{l:'TD',v:5}],
  "Jordan Reed|Washington Commanders|2010s-era":         [{l:'REC',v:87},{l:'YDS',v:952},{l:'TD',v:11}],
  "DeSean Jackson|Washington Commanders|2010s-era":      [{l:'REC',v:56},{l:'YDS',v:1169},{l:'TD',v:6}],
  "Alfred Morris|Washington Commanders|2010s-era":       [{l:'CAR',v:335},{l:'YDS',v:1613},{l:'TD',v:13},{l:'AVG',v:4.8}],
  "Robert Griffin III|Washington Commanders|2010s-era":  [{l:'YDS',v:3200},{l:'TD',v:20},{l:'INT',v:5},{l:'RTG',v:102.4}],
  "Vernon Davis|Washington Commanders|2010s-era":        [{l:'REC',v:48},{l:'YDS',v:584},{l:'TD',v:4}],

  // Green Bay Packers
  "Aaron Rodgers|Green Bay Packers|2010s-era":           [{l:'YDS',v:4643},{l:'TD',v:45},{l:'INT',v:6},{l:'RTG',v:122.5}],
  "Jordy Nelson|Green Bay Packers|2010s-era":            [{l:'REC',v:98},{l:'YDS',v:1519},{l:'TD',v:13}],
  "Davante Adams|Green Bay Packers|2010s-era":           [{l:'REC',v:111},{l:'YDS',v:1386},{l:'TD',v:13}],
  "Randall Cobb|Green Bay Packers|2010s-era":            [{l:'REC',v:91},{l:'YDS',v:1287},{l:'TD',v:12}],
  "Aaron Jones|Green Bay Packers|2010s-era":             [{l:'CAR',v:236},{l:'YDS',v:1084},{l:'TD',v:16},{l:'AVG',v:4.6}],
  "Jimmy Graham|Green Bay Packers|2010s-era":            [{l:'REC',v:55},{l:'YDS',v:636},{l:'TD',v:2}],
  "Jamaal Williams|Green Bay Packers|2010s-era":         [{l:'CAR',v:153},{l:'YDS',v:571},{l:'TD',v:5},{l:'AVG',v:3.7}],

  // Minnesota Vikings
  "Adrian Peterson|Minnesota Vikings|2010s-era":         [{l:'CAR',v:348},{l:'YDS',v:2097},{l:'TD',v:12},{l:'AVG',v:6.0}],
  "Stefon Diggs|Minnesota Vikings|2010s-era":            [{l:'REC',v:102},{l:'YDS',v:1021},{l:'TD',v:9}],
  "Adam Thielen|Minnesota Vikings|2010s-era":            [{l:'REC',v:113},{l:'YDS',v:1373},{l:'TD',v:9}],
  "Dalvin Cook|Minnesota Vikings|2010s-era":             [{l:'CAR',v:250},{l:'YDS',v:1135},{l:'TD',v:13},{l:'AVG',v:4.5}],
  "Kyle Rudolph|Minnesota Vikings|2010s-era":            [{l:'REC',v:57},{l:'YDS',v:532},{l:'TD',v:8}],
  "Percy Harvin|Minnesota Vikings|2010s-era":            [{l:'REC',v:62},{l:'YDS',v:677},{l:'TD',v:3}],
  "Latavius Murray|Minnesota Vikings|2010s-era":         [{l:'CAR',v:216},{l:'YDS',v:842},{l:'TD',v:8},{l:'AVG',v:3.9}],

  // Chicago Bears
  "Matt Forte|Chicago Bears|2010s-era":                  [{l:'CAR',v:203},{l:'YDS',v:997},{l:'TD',v:3},{l:'AVG',v:4.9}],
  "Brandon Marshall|Chicago Bears|2010s-era":            [{l:'REC',v:118},{l:'YDS',v:1508},{l:'TD',v:11}],
  "Alshon Jeffery|Chicago Bears|2010s-era":              [{l:'REC',v:89},{l:'YDS',v:1421},{l:'TD',v:7}],
  "Jay Cutler|Chicago Bears|2010s-era":                  [{l:'YDS',v:3659},{l:'TD',v:21},{l:'INT',v:11},{l:'RTG',v:92.3}],
  "Jordan Howard|Chicago Bears|2010s-era":               [{l:'CAR',v:252},{l:'YDS',v:1313},{l:'TD',v:6},{l:'AVG',v:5.2}],
  "Trey Burton|Chicago Bears|2010s-era":                 [{l:'REC',v:54},{l:'YDS',v:569},{l:'TD',v:6}],
  "Tarik Cohen|Chicago Bears|2010s-era":                 [{l:'CAR',v:99},{l:'YDS',v:444},{l:'TD',v:3},{l:'AVG',v:4.5}],
  "Allen Robinson|Chicago Bears|2010s-era":              [{l:'REC',v:98},{l:'YDS',v:1147},{l:'TD',v:5}],

  // Detroit Lions
  "Calvin Johnson|Detroit Lions|2010s-era":              [{l:'REC',v:122},{l:'YDS',v:1964},{l:'TD',v:5}],
  "Matthew Stafford|Detroit Lions|2010s-era":            [{l:'YDS',v:5038},{l:'TD',v:41},{l:'INT',v:16},{l:'RTG',v:97.2}],
  "Golden Tate|Detroit Lions|2010s-era":                 [{l:'REC',v:99},{l:'YDS',v:1331},{l:'TD',v:4}],
  "Marvin Jones|Detroit Lions|2010s-era":                [{l:'REC',v:61},{l:'YDS',v:1101},{l:'TD',v:9}],
  "Kenny Golladay|Detroit Lions|2010s-era":              [{l:'REC',v:65},{l:'YDS',v:1190},{l:'TD',v:11}],
  "T.J. Hockenson|Detroit Lions|2010s-era":              [{l:'REC',v:61},{l:'YDS',v:583},{l:'TD',v:4}],
  "Kerryon Johnson|Detroit Lions|2010s-era":             [{l:'CAR',v:118},{l:'YDS',v:641},{l:'TD',v:5},{l:'AVG',v:5.4}],

  // New Orleans Saints
  "Drew Brees|New Orleans Saints|2010s-era":             [{l:'YDS',v:5476},{l:'TD',v:46},{l:'INT',v:14},{l:'RTG',v:110.6}],
  "Michael Thomas|New Orleans Saints|2010s-era":         [{l:'REC',v:149},{l:'YDS',v:1725},{l:'TD',v:9}],
  "Jimmy Graham|New Orleans Saints|2010s-era":           [{l:'REC',v:86},{l:'YDS',v:1215},{l:'TD',v:16}],
  "Alvin Kamara|New Orleans Saints|2010s-era":           [{l:'CAR',v:194},{l:'YDS',v:883},{l:'TD',v:14},{l:'AVG',v:4.5}],
  "Mark Ingram|New Orleans Saints|2010s-era":            [{l:'CAR',v:230},{l:'YDS',v:1124},{l:'TD',v:12},{l:'AVG',v:4.9}],
  "Brandin Cooks|New Orleans Saints|2010s-era":          [{l:'REC',v:78},{l:'YDS',v:1173},{l:'TD',v:8}],
  "Marques Colston|New Orleans Saints|2010s-era":        [{l:'REC',v:80},{l:'YDS',v:1143},{l:'TD',v:8}],

  // Atlanta Falcons
  "Julio Jones|Atlanta Falcons|2010s-era":               [{l:'REC',v:136},{l:'YDS',v:1871},{l:'TD',v:8}],
  "Matt Ryan|Atlanta Falcons|2010s-era":                 [{l:'YDS',v:4944},{l:'TD',v:38},{l:'INT',v:7},{l:'RTG',v:117.1}],
  "Devonta Freeman|Atlanta Falcons|2010s-era":           [{l:'CAR',v:265},{l:'YDS',v:1056},{l:'TD',v:11},{l:'AVG',v:4.0}],
  "Tony Gonzalez|Atlanta Falcons|2010s-era":             [{l:'REC',v:93},{l:'YDS',v:930},{l:'TD',v:8}],
  "Roddy White|Atlanta Falcons|2010s-era":               [{l:'REC',v:115},{l:'YDS',v:1389},{l:'TD',v:10}],
  "Mohamed Sanu|Atlanta Falcons|2010s-era":              [{l:'REC',v:67},{l:'YDS',v:703},{l:'TD',v:5}],
  "Tevin Coleman|Atlanta Falcons|2010s-era":             [{l:'CAR',v:167},{l:'YDS',v:681},{l:'TD',v:10},{l:'AVG',v:4.1}],
  "Austin Hooper|Atlanta Falcons|2010s-era":             [{l:'REC',v:75},{l:'YDS',v:787},{l:'TD',v:6}],

  // Carolina Panthers
  "Cam Newton|Carolina Panthers|2010s-era":              [{l:'YDS',v:3837},{l:'TD',v:35},{l:'INT',v:10},{l:'RTG',v:99.4}],
  "Greg Olsen|Carolina Panthers|2010s-era":              [{l:'REC',v:77},{l:'YDS',v:1104},{l:'TD',v:7}],
  "Christian McCaffrey|Carolina Panthers|2010s-era":     [{l:'CAR',v:287},{l:'YDS',v:1387},{l:'TD',v:8},{l:'AVG',v:4.8}],
  "Steve Smith Sr.|Carolina Panthers|2010s-era":         [{l:'REC',v:64},{l:'YDS',v:745},{l:'TD',v:4}],
  "Kelvin Benjamin|Carolina Panthers|2010s-era":         [{l:'REC',v:74},{l:'YDS',v:1008},{l:'TD',v:7}],
  "DJ Moore|Carolina Panthers|2010s-era":                [{l:'REC',v:87},{l:'YDS',v:1175},{l:'TD',v:4}],
  "DeAngelo Williams|Carolina Panthers|2010s-era":       [{l:'CAR',v:210},{l:'YDS',v:836},{l:'TD',v:3},{l:'AVG',v:4.0}],

  // Tampa Bay Buccaneers
  "Mike Evans|Tampa Bay Buccaneers|2010s-era":           [{l:'REC',v:86},{l:'YDS',v:1524},{l:'TD',v:8}],
  "Jameis Winston|Tampa Bay Buccaneers|2010s-era":       [{l:'YDS',v:4042},{l:'TD',v:22},{l:'INT',v:15},{l:'RTG',v:84.2}],
  "Vincent Jackson|Tampa Bay Buccaneers|2010s-era":      [{l:'REC',v:72},{l:'YDS',v:1384},{l:'TD',v:8}],
  "Doug Martin|Tampa Bay Buccaneers|2010s-era":          [{l:'CAR',v:288},{l:'YDS',v:1402},{l:'TD',v:6},{l:'AVG',v:4.9}],
  "Cameron Brate|Tampa Bay Buccaneers|2010s-era":        [{l:'REC',v:57},{l:'YDS',v:660},{l:'TD',v:8}],
  "O.J. Howard|Tampa Bay Buccaneers|2010s-era":          [{l:'REC',v:34},{l:'YDS',v:565},{l:'TD',v:5}],

  // San Francisco 49ers
  "George Kittle|San Francisco 49ers|2010s-era":         [{l:'REC',v:88},{l:'YDS',v:1377},{l:'TD',v:5}],
  "Frank Gore|San Francisco 49ers|2010s-era":            [{l:'CAR',v:276},{l:'YDS',v:1128},{l:'TD',v:9},{l:'AVG',v:4.1}],
  "Anquan Boldin|San Francisco 49ers|2010s-era":         [{l:'REC',v:85},{l:'YDS',v:1179},{l:'TD',v:7}],
  "Vernon Davis|San Francisco 49ers|2010s-era":          [{l:'REC',v:56},{l:'YDS',v:914},{l:'TD',v:13}],
  "Jimmy Garoppolo|San Francisco 49ers|2010s-era":       [{l:'YDS',v:3978},{l:'TD',v:27},{l:'INT',v:13},{l:'RTG',v:102.0}],
  "Deebo Samuel|San Francisco 49ers|2010s-era":          [{l:'REC',v:57},{l:'YDS',v:802},{l:'TD',v:3}],
  "Raheem Mostert|San Francisco 49ers|2010s-era":        [{l:'CAR',v:137},{l:'YDS',v:772},{l:'TD',v:8},{l:'AVG',v:5.6}],

  // Seattle Seahawks
  "Russell Wilson|Seattle Seahawks|2010s-era":           [{l:'YDS',v:4024},{l:'TD',v:34},{l:'INT',v:8},{l:'RTG',v:110.1}],
  "Marshawn Lynch|Seattle Seahawks|2010s-era":           [{l:'CAR',v:280},{l:'YDS',v:1306},{l:'TD',v:13},{l:'AVG',v:4.7}],
  "Doug Baldwin|Seattle Seahawks|2010s-era":             [{l:'REC',v:78},{l:'YDS',v:1069},{l:'TD',v:14}],
  "Tyler Lockett|Seattle Seahawks|2010s-era":            [{l:'REC',v:82},{l:'YDS',v:1057},{l:'TD',v:8}],
  "Jimmy Graham|Seattle Seahawks|2010s-era":             [{l:'REC',v:48},{l:'YDS',v:605},{l:'TD',v:2}],
  "Chris Carson|Seattle Seahawks|2010s-era":             [{l:'CAR',v:247},{l:'YDS',v:1151},{l:'TD',v:9},{l:'AVG',v:4.7}],

  // Los Angeles Rams
  "Todd Gurley|Los Angeles Rams|2010s-era":              [{l:'CAR',v:256},{l:'YDS',v:1251},{l:'TD',v:17},{l:'AVG',v:4.9}],
  "Cooper Kupp|Los Angeles Rams|2010s-era":              [{l:'REC',v:94},{l:'YDS',v:1161},{l:'TD',v:10}],
  "Jared Goff|Los Angeles Rams|2010s-era":               [{l:'YDS',v:4688},{l:'TD',v:32},{l:'INT',v:12},{l:'RTG',v:101.1}],
  "Robert Woods|Los Angeles Rams|2010s-era":             [{l:'REC',v:86},{l:'YDS',v:1219},{l:'TD',v:6}],
  "Brandin Cooks|Los Angeles Rams|2010s-era":            [{l:'REC',v:80},{l:'YDS',v:1204},{l:'TD',v:5}],
  "Tyler Higbee|Los Angeles Rams|2010s-era":             [{l:'REC',v:69},{l:'YDS',v:734},{l:'TD',v:3}],
  "Steven Jackson|Los Angeles Rams|2010s-era":           [{l:'CAR',v:223},{l:'YDS',v:938},{l:'TD',v:5},{l:'AVG',v:4.2}],

  // Arizona Cardinals
  "Larry Fitzgerald|Arizona Cardinals|2010s-era":        [{l:'REC',v:109},{l:'YDS',v:1215},{l:'TD',v:9}],
  "Carson Palmer|Arizona Cardinals|2010s-era":           [{l:'YDS',v:4671},{l:'TD',v:35},{l:'INT',v:11},{l:'RTG',v:104.6}],
  "David Johnson|Arizona Cardinals|2010s-era":           [{l:'CAR',v:293},{l:'YDS',v:1239},{l:'TD',v:16},{l:'AVG',v:4.2}],
  "Christian Kirk|Arizona Cardinals|2010s-era":          [{l:'REC',v:68},{l:'YDS',v:752},{l:'TD',v:5}],
  "Kenyan Drake|Arizona Cardinals|2010s-era":            [{l:'CAR',v:162},{l:'YDS',v:768},{l:'TD',v:10},{l:'AVG',v:4.7}],

  // ── 2020s-era ──────────────────────────────────────────────────────────────

  // New England Patriots
  "Cam Newton|New England Patriots|2020s-era":           [{l:'YDS',v:2657},{l:'TD',v:8},{l:'INT',v:10},{l:'RTG',v:67.0}],
  "Mac Jones|New England Patriots|2020s-era":            [{l:'YDS',v:3801},{l:'TD',v:22},{l:'INT',v:13},{l:'RTG',v:92.5}],
  "Rhamondre Stevenson|New England Patriots|2020s-era":  [{l:'CAR',v:210},{l:'YDS',v:1040},{l:'TD',v:5},{l:'AVG',v:5.0}],
  "Hunter Henry|New England Patriots|2020s-era":         [{l:'REC',v:50},{l:'YDS',v:603},{l:'TD',v:9}],

  // Buffalo Bills
  "Josh Allen|Buffalo Bills|2020s-era":                  [{l:'YDS',v:4544},{l:'TD',v:37},{l:'INT',v:10},{l:'RTG',v:107.2}],
  "Stefon Diggs|Buffalo Bills|2020s-era":                [{l:'REC',v:127},{l:'YDS',v:1535},{l:'TD',v:8}],
  "Dawson Knox|Buffalo Bills|2020s-era":                 [{l:'REC',v:49},{l:'YDS',v:587},{l:'TD',v:9}],
  "Gabe Davis|Buffalo Bills|2020s-era":                  [{l:'REC',v:48},{l:'YDS',v:836},{l:'TD',v:7}],
  "James Cook|Buffalo Bills|2020s-era":                  [{l:'CAR',v:223},{l:'YDS',v:1122},{l:'TD',v:11},{l:'AVG',v:5.0}],

  // Miami Dolphins
  "Tyreek Hill|Miami Dolphins|2020s-era":                [{l:'REC',v:119},{l:'YDS',v:1710},{l:'TD',v:7}],
  "Tua Tagovailoa|Miami Dolphins|2020s-era":             [{l:'YDS',v:3548},{l:'TD',v:25},{l:'INT',v:8},{l:'RTG',v:105.5}],
  "Jaylen Waddle|Miami Dolphins|2020s-era":              [{l:'REC',v:104},{l:'YDS',v:1015},{l:'TD',v:6}],
  "De'Von Achane|Miami Dolphins|2020s-era":              [{l:'CAR',v:203},{l:'YDS',v:1098},{l:'TD',v:8},{l:'AVG',v:5.4}],
  "Raheem Mostert|Miami Dolphins|2020s-era":             [{l:'CAR',v:229},{l:'YDS',v:1012},{l:'TD',v:18},{l:'AVG',v:4.4}],

  // New York Jets
  "Garrett Wilson|New York Jets|2020s-era":              [{l:'REC',v:83},{l:'YDS',v:1103},{l:'TD',v:4}],
  "Breece Hall|New York Jets|2020s-era":                 [{l:'CAR',v:289},{l:'YDS',v:1058},{l:'TD',v:9},{l:'AVG',v:3.7}],
  "Aaron Rodgers|New York Jets|2020s-era":               [{l:'YDS',v:4299},{l:'TD',v:48},{l:'INT',v:5},{l:'RTG',v:121.5}],
  "Tyler Conklin|New York Jets|2020s-era":               [{l:'REC',v:58},{l:'YDS',v:593},{l:'TD',v:3}],

  // Baltimore Ravens
  "Lamar Jackson|Baltimore Ravens|2020s-era":            [{l:'YDS',v:3678},{l:'TD',v:24},{l:'INT',v:7},{l:'RTG',v:102.7}],
  "Mark Andrews|Baltimore Ravens|2020s-era":             [{l:'REC',v:107},{l:'YDS',v:1361},{l:'TD',v:9}],
  "Derrick Henry|Baltimore Ravens|2020s-era":            [{l:'CAR',v:302},{l:'YDS',v:1921},{l:'TD',v:16},{l:'AVG',v:5.0}],
  "Zay Flowers|Baltimore Ravens|2020s-era":              [{l:'REC',v:77},{l:'YDS',v:858},{l:'TD',v:5}],
  "Rashod Bateman|Baltimore Ravens|2020s-era":           [{l:'REC',v:46},{l:'YDS',v:637},{l:'TD',v:3}],
  "Gus Edwards|Baltimore Ravens|2020s-era":              [{l:'CAR',v:152},{l:'YDS',v:764},{l:'TD',v:6},{l:'AVG',v:5.0}],

  // Pittsburgh Steelers
  "Najee Harris|Pittsburgh Steelers|2020s-era":          [{l:'CAR',v:307},{l:'YDS',v:1200},{l:'TD',v:7},{l:'AVG',v:3.9}],
  "Diontae Johnson|Pittsburgh Steelers|2020s-era":       [{l:'REC',v:107},{l:'YDS',v:1161},{l:'TD',v:8}],
  "George Pickens|Pittsburgh Steelers|2020s-era":        [{l:'REC',v:63},{l:'YDS',v:1140},{l:'TD',v:5}],
  "Pat Freiermuth|Pittsburgh Steelers|2020s-era":        [{l:'REC',v:63},{l:'YDS',v:732},{l:'TD',v:4}],
  "Russell Wilson|Pittsburgh Steelers|2020s-era":        [{l:'YDS',v:3070},{l:'TD',v:26},{l:'INT',v:8},{l:'RTG',v:92.2}],

  // Cleveland Browns
  "Nick Chubb|Cleveland Browns|2020s-era":               [{l:'CAR',v:302},{l:'YDS',v:1525},{l:'TD',v:12},{l:'AVG',v:5.0}],
  "Amari Cooper|Cleveland Browns|2020s-era":             [{l:'REC',v:78},{l:'YDS',v:1160},{l:'TD',v:9}],
  "Deshaun Watson|Cleveland Browns|2020s-era":           [{l:'YDS',v:2437},{l:'TD',v:15},{l:'INT',v:9},{l:'RTG',v:83.5}],
  "David Njoku|Cleveland Browns|2020s-era":              [{l:'REC',v:81},{l:'YDS',v:882},{l:'TD',v:6}],

  // Cincinnati Bengals
  "Joe Burrow|Cincinnati Bengals|2020s-era":             [{l:'YDS',v:4611},{l:'TD',v:34},{l:'INT',v:14},{l:'RTG',v:108.3}],
  "Ja'Marr Chase|Cincinnati Bengals|2020s-era":          [{l:'REC',v:81},{l:'YDS',v:1455},{l:'TD',v:13}],
  "Tee Higgins|Cincinnati Bengals|2020s-era":            [{l:'REC',v:74},{l:'YDS',v:1029},{l:'TD',v:7}],
  "Joe Mixon|Cincinnati Bengals|2020s-era":              [{l:'CAR',v:292},{l:'YDS',v:1205},{l:'TD',v:13},{l:'AVG',v:4.1}],
  "Tyler Boyd|Cincinnati Bengals|2020s-era":             [{l:'REC',v:79},{l:'YDS',v:841},{l:'TD',v:4}],

  // Indianapolis Colts
  "Jonathan Taylor|Indianapolis Colts|2020s-era":        [{l:'CAR',v:332},{l:'YDS',v:1811},{l:'TD',v:18},{l:'AVG',v:5.5}],
  "Michael Pittman Jr.|Indianapolis Colts|2020s-era":    [{l:'REC',v:99},{l:'YDS',v:1082},{l:'TD',v:4}],

  // Houston Texans
  "C.J. Stroud|Houston Texans|2020s-era":                [{l:'YDS',v:4108},{l:'TD',v:23},{l:'INT',v:5},{l:'RTG',v:100.8}],
  "Nico Collins|Houston Texans|2020s-era":               [{l:'REC',v:80},{l:'YDS',v:1297},{l:'TD',v:8}],
  "Stefon Diggs|Houston Texans|2020s-era":               [{l:'REC',v:127},{l:'YDS',v:1535},{l:'TD',v:8}],
  "Joe Mixon|Houston Texans|2020s-era":                  [{l:'CAR',v:271},{l:'YDS',v:1191},{l:'TD',v:14},{l:'AVG',v:4.4}],
  "Tank Dell|Houston Texans|2020s-era":                  [{l:'REC',v:47},{l:'YDS',v:709},{l:'TD',v:7}],

  // Jacksonville Jaguars
  "Trevor Lawrence|Jacksonville Jaguars|2020s-era":      [{l:'YDS',v:4113},{l:'TD',v:25},{l:'INT',v:8},{l:'RTG',v:95.2}],
  "Travis Etienne|Jacksonville Jaguars|2020s-era":       [{l:'CAR',v:220},{l:'YDS',v:1125},{l:'TD',v:5},{l:'AVG',v:5.1}],
  "Calvin Ridley|Jacksonville Jaguars|2020s-era":        [{l:'REC',v:76},{l:'YDS',v:1016},{l:'TD',v:8}],
  "Evan Engram|Jacksonville Jaguars|2020s-era":          [{l:'REC',v:114},{l:'YDS',v:1290},{l:'TD',v:8}],
  "Christian Kirk|Jacksonville Jaguars|2020s-era":       [{l:'REC',v:84},{l:'YDS',v:1108},{l:'TD',v:8}],

  // Tennessee Titans
  "Derrick Henry|Tennessee Titans|2020s-era":            [{l:'CAR',v:378},{l:'YDS',v:2027},{l:'TD',v:17},{l:'AVG',v:5.4}],
  "A.J. Brown|Tennessee Titans|2020s-era":               [{l:'REC',v:70},{l:'YDS',v:1075},{l:'TD',v:11}],
  "Ryan Tannehill|Tennessee Titans|2020s-era":           [{l:'YDS',v:3819},{l:'TD',v:33},{l:'INT',v:7},{l:'RTG',v:106.5}],
  "Treylon Burks|Tennessee Titans|2020s-era":            [{l:'REC',v:39},{l:'YDS',v:444},{l:'TD',v:2}],

  // Kansas City Chiefs
  "Patrick Mahomes|Kansas City Chiefs|2020s-era":        [{l:'YDS',v:5250},{l:'TD',v:41},{l:'INT',v:12},{l:'RTG',v:105.2}],
  "Travis Kelce|Kansas City Chiefs|2020s-era":           [{l:'REC',v:105},{l:'YDS',v:1416},{l:'TD',v:11}],
  "Tyreek Hill|Kansas City Chiefs|2020s-era":            [{l:'REC',v:87},{l:'YDS',v:1276},{l:'TD',v:15}],
  "Rashee Rice|Kansas City Chiefs|2020s-era":            [{l:'REC',v:79},{l:'YDS',v:938},{l:'TD',v:7}],
  "Isiah Pacheco|Kansas City Chiefs|2020s-era":          [{l:'CAR',v:255},{l:'YDS',v:1122},{l:'TD',v:7},{l:'AVG',v:4.4}],

  // Las Vegas Raiders
  "Davante Adams|Las Vegas Raiders|2020s-era":           [{l:'REC',v:100},{l:'YDS',v:1516},{l:'TD',v:14}],
  "Josh Jacobs|Las Vegas Raiders|2020s-era":             [{l:'CAR',v:340},{l:'YDS',v:1653},{l:'TD',v:12},{l:'AVG',v:4.9}],
  "Darren Waller|Las Vegas Raiders|2020s-era":           [{l:'REC',v:107},{l:'YDS',v:1196},{l:'TD',v:9}],
  "Derek Carr|Las Vegas Raiders|2020s-era":              [{l:'YDS',v:4103},{l:'TD',v:27},{l:'INT',v:9},{l:'RTG',v:101.4}],
  "Hunter Renfrow|Las Vegas Raiders|2020s-era":          [{l:'REC',v:103},{l:'YDS',v:1038},{l:'TD',v:9}],

  // Los Angeles Chargers
  "Justin Herbert|Los Angeles Chargers|2020s-era":       [{l:'YDS',v:5014},{l:'TD',v:38},{l:'INT',v:15},{l:'RTG',v:102.5}],
  "Keenan Allen|Los Angeles Chargers|2020s-era":         [{l:'REC',v:97},{l:'YDS',v:1243},{l:'TD',v:8}],
  "Austin Ekeler|Los Angeles Chargers|2020s-era":        [{l:'CAR',v:228},{l:'YDS',v:915},{l:'TD',v:13},{l:'AVG',v:4.0}],
  "Mike Williams|Los Angeles Chargers|2020s-era":        [{l:'REC',v:76},{l:'YDS',v:1146},{l:'TD',v:11}],

  // Denver Broncos
  "Russell Wilson|Denver Broncos|2020s-era":             [{l:'YDS',v:3524},{l:'TD',v:16},{l:'INT',v:11},{l:'RTG',v:84.4}],
  "Javonte Williams|Denver Broncos|2020s-era":           [{l:'CAR',v:203},{l:'YDS',v:903},{l:'TD',v:7},{l:'AVG',v:4.4}],
  "Courtland Sutton|Denver Broncos|2020s-era":           [{l:'REC',v:59},{l:'YDS',v:839},{l:'TD',v:10}],
  "Jerry Jeudy|Denver Broncos|2020s-era":                [{l:'REC',v:67},{l:'YDS',v:972},{l:'TD',v:6}],

  // Dallas Cowboys
  "CeeDee Lamb|Dallas Cowboys|2020s-era":                [{l:'REC',v:135},{l:'YDS',v:1749},{l:'TD',v:12}],
  "Dak Prescott|Dallas Cowboys|2020s-era":               [{l:'YDS',v:4516},{l:'TD',v:36},{l:'INT',v:9},{l:'RTG',v:105.8}],
  "Ezekiel Elliott|Dallas Cowboys|2020s-era":            [{l:'CAR',v:244},{l:'YDS',v:979},{l:'TD',v:6},{l:'AVG',v:4.0}],
  "Tony Pollard|Dallas Cowboys|2020s-era":               [{l:'CAR',v:193},{l:'YDS',v:1007},{l:'TD',v:12},{l:'AVG',v:5.2}],
  "Jake Ferguson|Dallas Cowboys|2020s-era":              [{l:'REC',v:71},{l:'YDS',v:761},{l:'TD',v:5}],

  // Philadelphia Eagles
  "Jalen Hurts|Philadelphia Eagles|2020s-era":           [{l:'YDS',v:3701},{l:'TD',v:22},{l:'INT',v:6},{l:'RTG',v:101.5}],
  "A.J. Brown|Philadelphia Eagles|2020s-era":            [{l:'REC',v:88},{l:'YDS',v:1496},{l:'TD',v:11}],
  "DeVonta Smith|Philadelphia Eagles|2020s-era":         [{l:'REC',v:95},{l:'YDS',v:1196},{l:'TD',v:7}],
  "D'Andre Swift|Philadelphia Eagles|2020s-era":         [{l:'CAR',v:229},{l:'YDS',v:1049},{l:'TD',v:5},{l:'AVG',v:4.6}],
  "Dallas Goedert|Philadelphia Eagles|2020s-era":        [{l:'REC',v:59},{l:'YDS',v:760},{l:'TD',v:5}],

  // New York Giants
  "Saquon Barkley|New York Giants|2020s-era":            [{l:'CAR',v:295},{l:'YDS',v:1312},{l:'TD',v:10},{l:'AVG',v:4.4}],
  "Daniel Jones|New York Giants|2020s-era":              [{l:'YDS',v:3205},{l:'TD',v:15},{l:'INT',v:5},{l:'RTG',v:92.5}],
  "Darren Waller|New York Giants|2020s-era":             [{l:'REC',v:52},{l:'YDS',v:552},{l:'TD',v:1}],

  // Washington Commanders
  "Terry McLaurin|Washington Commanders|2020s-era":      [{l:'REC',v:87},{l:'YDS',v:1118},{l:'TD',v:4}],
  "Antonio Gibson|Washington Commanders|2020s-era":      [{l:'CAR',v:258},{l:'YDS',v:1037},{l:'TD',v:7},{l:'AVG',v:4.0}],
  "Jayden Daniels|Washington Commanders|2020s-era":      [{l:'YDS',v:3568},{l:'TD',v:25},{l:'INT',v:4},{l:'RTG',v:104.8}],
  "Brian Robinson Jr.|Washington Commanders|2020s-era":  [{l:'CAR',v:172},{l:'YDS',v:797},{l:'TD',v:8},{l:'AVG',v:4.6}],

  // Green Bay Packers
  "Aaron Rodgers|Green Bay Packers|2020s-era":           [{l:'YDS',v:4299},{l:'TD',v:48},{l:'INT',v:5},{l:'RTG',v:121.5}],
  "Davante Adams|Green Bay Packers|2020s-era":           [{l:'REC',v:123},{l:'YDS',v:1553},{l:'TD',v:11}],
  "Jordan Love|Green Bay Packers|2020s-era":             [{l:'YDS',v:4159},{l:'TD',v:32},{l:'INT',v:11},{l:'RTG',v:96.1}],
  "Aaron Jones|Green Bay Packers|2020s-era":             [{l:'CAR',v:201},{l:'YDS',v:1104},{l:'TD',v:9},{l:'AVG',v:5.5}],
  "Christian Watson|Green Bay Packers|2020s-era":        [{l:'REC',v:41},{l:'YDS',v:611},{l:'TD',v:7}],
  "Romeo Doubs|Green Bay Packers|2020s-era":             [{l:'REC',v:59},{l:'YDS',v:674},{l:'TD',v:4}],

  // Minnesota Vikings
  "Justin Jefferson|Minnesota Vikings|2020s-era":        [{l:'REC',v:128},{l:'YDS',v:1809},{l:'TD',v:8}],
  "Kirk Cousins|Minnesota Vikings|2020s-era":            [{l:'YDS',v:4265},{l:'TD',v:35},{l:'INT',v:13},{l:'RTG',v:105.0}],
  "Dalvin Cook|Minnesota Vikings|2020s-era":             [{l:'CAR',v:312},{l:'YDS',v:1557},{l:'TD',v:16},{l:'AVG',v:5.0}],
  "T.J. Hockenson|Minnesota Vikings|2020s-era":          [{l:'REC',v:95},{l:'YDS',v:960},{l:'TD',v:5}],
  "Adam Thielen|Minnesota Vikings|2020s-era":            [{l:'REC',v:74},{l:'YDS',v:925},{l:'TD',v:14}],
  "Jordan Addison|Minnesota Vikings|2020s-era":          [{l:'REC',v:70},{l:'YDS',v:911},{l:'TD',v:9}],

  // Chicago Bears
  "Caleb Williams|Chicago Bears|2020s-era":              [{l:'YDS',v:3541},{l:'TD',v:20},{l:'INT',v:6},{l:'RTG',v:91.7}],
  "D.J. Moore|Chicago Bears|2020s-era":                  [{l:'REC',v:96},{l:'YDS',v:1364},{l:'TD',v:8}],
  "Keenan Allen|Chicago Bears|2020s-era":                [{l:'REC',v:97},{l:'YDS',v:1243},{l:'TD',v:8}],
  "Cole Kmet|Chicago Bears|2020s-era":                   [{l:'REC',v:51},{l:'YDS',v:544},{l:'TD',v:5}],

  // Detroit Lions
  "Amon-Ra St. Brown|Detroit Lions|2020s-era":           [{l:'REC',v:119},{l:'YDS',v:1515},{l:'TD',v:10}],
  "Jared Goff|Detroit Lions|2020s-era":                  [{l:'YDS',v:4575},{l:'TD',v:29},{l:'INT',v:12},{l:'RTG',v:100.6}],
  "Jahmyr Gibbs|Detroit Lions|2020s-era":                [{l:'CAR',v:182},{l:'YDS',v:945},{l:'TD',v:10},{l:'AVG',v:5.2}],
  "David Montgomery|Detroit Lions|2020s-era":            [{l:'CAR',v:219},{l:'YDS',v:1015},{l:'TD',v:13},{l:'AVG',v:4.6}],
  "Sam LaPorta|Detroit Lions|2020s-era":                 [{l:'REC',v:86},{l:'YDS',v:889},{l:'TD',v:10}],
  "Jameson Williams|Detroit Lions|2020s-era":            [{l:'REC',v:52},{l:'YDS',v:747},{l:'TD',v:5}],

  // New Orleans Saints
  "Alvin Kamara|New Orleans Saints|2020s-era":           [{l:'CAR',v:187},{l:'YDS',v:932},{l:'TD',v:16},{l:'AVG',v:5.0}],
  "Michael Thomas|New Orleans Saints|2020s-era":         [{l:'REC',v:57},{l:'YDS',v:625},{l:'TD',v:4}],
  "Chris Olave|New Orleans Saints|2020s-era":            [{l:'REC',v:73},{l:'YDS',v:1089},{l:'TD',v:3}],
  "Derek Carr|New Orleans Saints|2020s-era":             [{l:'YDS',v:2436},{l:'TD',v:15},{l:'INT',v:12},{l:'RTG',v:79.1}],
  "Juwan Johnson|New Orleans Saints|2020s-era":          [{l:'REC',v:45},{l:'YDS',v:399},{l:'TD',v:7}],

  // Atlanta Falcons
  "Bijan Robinson|Atlanta Falcons|2020s-era":            [{l:'CAR',v:297},{l:'YDS',v:1159},{l:'TD',v:14},{l:'AVG',v:3.9}],
  "Kyle Pitts|Atlanta Falcons|2020s-era":                [{l:'REC',v:68},{l:'YDS',v:1026},{l:'TD',v:1}],
  "Drake London|Atlanta Falcons|2020s-era":              [{l:'REC',v:100},{l:'YDS',v:1057},{l:'TD',v:7}],
  "Kirk Cousins|Atlanta Falcons|2020s-era":              [{l:'YDS',v:3508},{l:'TD',v:18},{l:'INT',v:16},{l:'RTG',v:79.2}],
  "Tyler Allgeier|Atlanta Falcons|2020s-era":            [{l:'CAR',v:190},{l:'YDS',v:878},{l:'TD',v:6},{l:'AVG',v:4.6}],

  // Carolina Panthers
  "Christian McCaffrey|Carolina Panthers|2020s-era":     [{l:'CAR',v:78},{l:'YDS',v:442},{l:'TD',v:5},{l:'AVG',v:5.7}],
  "DJ Moore|Carolina Panthers|2020s-era":                [{l:'REC',v:93},{l:'YDS',v:1157},{l:'TD',v:5}],
  "Bryce Young|Carolina Panthers|2020s-era":             [{l:'YDS',v:2877},{l:'TD',v:11},{l:'INT',v:10},{l:'RTG',v:71.4}],
  "Adam Thielen|Carolina Panthers|2020s-era":            [{l:'REC',v:67},{l:'YDS',v:726},{l:'TD',v:10}],
  "Chuba Hubbard|Carolina Panthers|2020s-era":           [{l:'CAR',v:163},{l:'YDS',v:625},{l:'TD',v:4},{l:'AVG',v:3.8}],

  // Tampa Bay Buccaneers
  "Tom Brady|Tampa Bay Buccaneers|2020s-era":            [{l:'YDS',v:4294},{l:'TD',v:43},{l:'INT',v:12},{l:'RTG',v:102.1}],
  "Mike Evans|Tampa Bay Buccaneers|2020s-era":           [{l:'REC',v:77},{l:'YDS',v:1124},{l:'TD',v:14}],
  "Chris Godwin|Tampa Bay Buccaneers|2020s-era":         [{l:'REC',v:98},{l:'YDS',v:1103},{l:'TD',v:5}],
  "Rob Gronkowski|Tampa Bay Buccaneers|2020s-era":       [{l:'REC',v:55},{l:'YDS',v:802},{l:'TD',v:6}],
  "Leonard Fournette|Tampa Bay Buccaneers|2020s-era":    [{l:'CAR',v:180},{l:'YDS',v:812},{l:'TD',v:8},{l:'AVG',v:4.5}],
  "Baker Mayfield|Tampa Bay Buccaneers|2020s-era":       [{l:'YDS',v:4044},{l:'TD',v:36},{l:'INT',v:11},{l:'RTG',v:107.7}],

  // San Francisco 49ers
  "Christian McCaffrey|San Francisco 49ers|2020s-era":   [{l:'CAR',v:272},{l:'YDS',v:1459},{l:'TD',v:14},{l:'AVG',v:5.4}],
  "George Kittle|San Francisco 49ers|2020s-era":         [{l:'REC',v:65},{l:'YDS',v:1020},{l:'TD',v:9}],
  "Deebo Samuel|San Francisco 49ers|2020s-era":          [{l:'REC',v:77},{l:'YDS',v:1405},{l:'TD',v:6}],
  "Brandon Aiyuk|San Francisco 49ers|2020s-era":         [{l:'REC',v:75},{l:'YDS',v:1342},{l:'TD',v:7}],
  "Brock Purdy|San Francisco 49ers|2020s-era":           [{l:'YDS',v:4280},{l:'TD',v:31},{l:'INT',v:11},{l:'RTG',v:113.0}],

  // Seattle Seahawks
  "DK Metcalf|Seattle Seahawks|2020s-era":               [{l:'REC',v:83},{l:'YDS',v:1303},{l:'TD',v:10}],
  "Tyler Lockett|Seattle Seahawks|2020s-era":            [{l:'REC',v:100},{l:'YDS',v:1054},{l:'TD',v:10}],
  "Geno Smith|Seattle Seahawks|2020s-era":               [{l:'YDS',v:4282},{l:'TD',v:30},{l:'INT',v:11},{l:'RTG',v:100.9}],
  "Jaxon Smith-Njigba|Seattle Seahawks|2020s-era":       [{l:'REC',v:80},{l:'YDS',v:628},{l:'TD',v:3}],
  "Noah Fant|Seattle Seahawks|2020s-era":                [{l:'REC',v:46},{l:'YDS',v:501},{l:'TD',v:4}],

  // Los Angeles Rams
  "Cooper Kupp|Los Angeles Rams|2020s-era":              [{l:'REC',v:145},{l:'YDS',v:1947},{l:'TD',v:16}],
  "Matthew Stafford|Los Angeles Rams|2020s-era":         [{l:'YDS',v:4886},{l:'TD',v:41},{l:'INT',v:17},{l:'RTG',v:102.9}],
  "Tyler Higbee|Los Angeles Rams|2020s-era":             [{l:'REC',v:61},{l:'YDS',v:560},{l:'TD',v:4}],
  "Cam Akers|Los Angeles Rams|2020s-era":                [{l:'CAR',v:149},{l:'YDS',v:811},{l:'TD',v:6},{l:'AVG',v:5.4}],
  "Van Jefferson|Los Angeles Rams|2020s-era":            [{l:'REC',v:50},{l:'YDS',v:802},{l:'TD',v:6}],

  // Arizona Cardinals
  "Kyler Murray|Arizona Cardinals|2020s-era":            [{l:'YDS',v:3971},{l:'TD',v:26},{l:'INT',v:12},{l:'RTG',v:100.9}],
  "DeAndre Hopkins|Arizona Cardinals|2020s-era":         [{l:'REC',v:115},{l:'YDS',v:1407},{l:'TD',v:6}],
  "James Conner|Arizona Cardinals|2020s-era":            [{l:'CAR',v:202},{l:'YDS',v:752},{l:'TD',v:15},{l:'AVG',v:3.7}],
  "Zach Ertz|Arizona Cardinals|2020s-era":               [{l:'REC',v:47},{l:'YDS',v:474},{l:'TD',v:5}],
  "Marquise Brown|Arizona Cardinals|2020s-era":          [{l:'REC',v:78},{l:'YDS',v:1009},{l:'TD',v:7}],
};
