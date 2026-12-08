/*!
 * KO/EN bilingual switch — dictionary overlay, zero network requests. (v3)
 *
 *   <script src="i18n.js" data-theme="light" data-slot=".topbar__inner" defer></script>
 *
 * Language choice, in order:
 *   1) ?lang=ko|en
 *   2) localStorage pick of a manual toggle
 *   3) automatic: Asia/Seoul timezone or a Korean browser locale -> ko, otherwise en
 * Writes <html lang="en" data-lang="en"> so hub-nav.js follows.
 * The KO/EN control sits in the page header (data-slot) and falls back to a fixed pill.
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 */
(function () {
  'use strict';

  var DICT = {
")까지 원 세션의 요구를 그대로 담았습니다.": ") cover the original session's requirements.",
"1인칭": "First person",
"1호선 표시 전환": "Toggle line 1",
"2026-07-15 세션에서 만든 「서울 지하철 실시간 열차 위치 대시보드」를 다시 세웠습니다. 원본은 서울시 노선도 SVG 위에 414개 역 좌표를 얹고, 열차 마커·여행 애니메이션·1인칭 시점을 얹는 단일 HTML이었습니다. SVG 파일이 백업에 없어, 같은 역할을 하는 실좌표 노선 데이터를 공개 GeoJSON으로 다시 만들고(435역), 그 위에 열차·여행 모드를 새로 구현했습니다.": "This rebuilds the live train dashboard made in the session of 15 July 2026. The original was a single HTML page that laid 414 station coordinates over a city line-map SVG and added train markers, a travel animation and a first-person view. The SVG was not in the backup, so the line data was rebuilt from public GeoJSON with real coordinates (435 stations) and the train and travel modes were implemented again on top of it.",
"2026-12-08 재구축": "Rebuilt 2026-12-08",
"2호선 표시 전환": "Toggle line 2",
"3호선 표시 전환": "Toggle line 3",
"4호선 표시 전환": "Toggle line 4",
"5호선 표시 전환": "Toggle line 5",
"6호선 표시 전환": "Toggle line 6",
"7호선 표시 전환": "Toggle line 7",
"8호선 표시 전환": "Toggle line 8",
"9개 호선 ·": "9 lines ·",
"9호선 표시 전환": "Toggle line 9",
"?from=서울역&to=강남&speed=60": "?from=Seoul&to=Gangnam&speed=60",
"© 2026 송창기 · MIT License": "© 2026 Song Chang-gi · MIT License",
"— 1~8호선은 2015 스냅샷, 9호선은 3단계(중앙보훈병원)까지입니다. 이후 개통·연장 구간은 데이터에 없습니다.": "— Lines 1–8 are a 2015 snapshot; line 9 runs to phase 3 (Jungangbohun Hospital). Later openings and extensions are not in the data.",
"— 서울시": "— Seoul",
"— 역 간 2.1분 가정으로 계산한 추정치이며 실제 시각표가 아닙니다.": "— Estimates that assume 2.1 minutes between stations; they are not the actual timetable.",
"⇅ 바꾸기": "⇅ Swap",
"가능": "Ganeung",
"가락시장": "Garak Market",
"가산디지털단지": "Gasan Digital Complex",
"가양": "Gayang",
"간석": "Ganseok",
"강남": "Gangnam",
"강남구청": "Gangnam-gu Office",
"강동": "Gangdong",
"강동구청": "Gangdong-gu Office",
"강변": "Gangbyeon",
"개롱": "Gaerong",
"개봉": "Gaebong",
"개화": "Gaehwa",
"개화산": "Gaehwasan",
"거여": "Geoyeo",
"건대입구": "Konkuk Univ.",
"경마공원": "Seoul Racecourse Park",
"경복궁": "Gyeongbokgung",
"경찰병원": "National Police Hospital",
"고덕": "Godeok",
"고려대": "Korea Univ.",
"고속터미널": "Express Bus Terminal",
"고잔": "Gojan",
"고지": "Notices",
"공덕": "Gongdeok",
"공릉": "Gongneung",
"공항시장": "Airport Market",
"과천": "Gwacheon",
"관악": "Gwanak",
"광나루": "Gwangnaru",
"광명": "Kwangmyung",
"광명사거리": "Gwangmyeongsageori",
"광운대": "Kwangwoon Univ.",
"광화문": "Gwanghwamun",
"광흥창": "Gwangheungchang",
"교대": "Seoul Nat'l Univ. of Education",
"구로": "Guro",
"구로디지털단지": "Guro Digital Complex",
"구반포": "Gubanpo",
"구산": "Gusan",
"구의": "Guui",
"구일": "Guil",
"구파발": "Gupabal",
"국회의사당": "National Assembly",
"군자": "Gunja",
"군포": "Gunpo",
"굴포천": "Gulpocheon",
"굽은다리": "Gubeundari",
"금정": "Geumjeong",
"금천구청": "Geumcheon-Gu Office",
"금호": "Geumho",
"길동": "Gil-dong",
"길음": "Gireum",
"김포공항": "Gimpo Int'I Airport",
"까치산": "Kkachisan",
"까치울": "Kkachiul",
"낙성대": "Nakseongdae",
"남구로": "Namguro",
"남부터미널": "Nambu Bus Terminal",
"남성": "Namseong",
"남영": "Namyeong",
"남태령": "Namtaeryeong",
"남한산성입구": "Namhansanseong",
"내방": "Naebang",
"노들": "Nodeul",
"노량진": "Noryangjin",
"노선 범위": "Line coverage",
"노선·역 좌표는 공개 GeoJSON 스냅샷과 공개 자료로 재구성했습니다. 열차 위치 API는 서울 열린데이터광장의 실시간 지하철 위치정보를 씁니다.": "Line and station coordinates were rebuilt from public GeoJSON snapshots and open data. Train positions come from the Seoul Open Data Plaza real-time subway location API.",
"노선도": "Line map",
"노선을 따라 움직이는 마커, 출발역에서 도착역까지 아래에서 위로 흐르는 1인칭 시점, 속도 조절 (1~120배), 공유 링크(": "Markers moving along the route, a first-person view flowing from origin to destination, speed control (1–120×) and a share link (",
"노원": "Nowon",
"녹번": "Nokbeon",
"녹사평": "Noksapyeong",
"녹양": "Nogyang",
"녹천": "Nokcheon",
"논현": "Nonhyeon",
"단대오거리": "Dandaeogeori",
"답십리": "Dapsimni",
"당고개": "Danggogae",
"당산": "Dangsan",
"당정": "Dangjeong",
"대곡": "Daegok",
"대공원": "Seoul Grand Park",
"대림": "Daerim",
"대방": "Daebang",
"대야미": "Daeyami",
"대청": "Daecheong",
"대치": "Daechi",
"대화": "Daehwa",
"대흥": "Daeheung",
"덕계": "Deokgye",
"덕정": "Deokjeong",
"데이터 재생성": "Regenerating the data",
"데이터·한계": "Data & limits",
"데이터와 한계": "Data and limits",
"도곡": "Dogok",
"도림천": "Dorimcheon",
"도봉": "Dobong",
"도봉산": "Dobongsan",
"도원": "Dowon",
"도착역": "To",
"도화": "Dohwa",
"독립문": "Dongnimmun",
"독바위": "Dokbawi",
"독산": "Doksan",
"돌곶이": "Dolgoji",
"동대문": "Line4 Dongdaemun Station",
"동대문역사문화공원": "Dongdaemun History and Culture Park",
"동대입구": "Dongguk Univ.",
"동두천": "Dongducheon",
"동두천중앙": "Dongducheonjungang",
"동묘앞": "Dongmyo",
"동암": "Dongam",
"동인천": "Dongincheon",
"동작": "Dongjak",
"두정": "Dujeong",
"둔촌동": "Dunchon-dong",
"둔촌오륜": "Dunchon Oryun",
"등촌": "Deungchon",
"디지털미디어시티": "Digital Media City",
"뚝섬": "Ttukseom",
"뚝섬유원지": "Ttukseom Resort",
"를 공개 GeoJSON으로 다시 만들고(435역), 그 위에 열차·여행 모드를 새로 구현했습니다.": " from public GeoJSON (435 stations) and rebuilt the train and travel modes on top.",
"를 함수로 배포하면 실시간으로 전환되고, 기본 정적 배포는 시뮬레이션으로 동작합니다.": " is deployed as a function the board switches to live; the default static deployment runs on simulation.",
"마곡": "Magok",
"마곡나루": "Magongnaru",
"마두": "Madu",
"마들": "Madeul",
"마장": "Majang",
"마천": "Macheon",
"마포": "Mapo",
"마포구청": "Mapo-gu Office",
"망원": "Mangwon",
"망월사": "Mangwolsa",
"매봉": "Maebong",
"먹골": "Meokgol",
"면목": "Myeonmok",
"명동": "Myeong-dong",
"명일": "Myeongil",
"명학": "Myeonghak",
"모란": "Moran",
"목동": "Mok-dong",
"몽촌토성": "Mongchontoseong",
"무악재": "Muakjae",
"문래": "Mullae",
"문정": "Munjeong",
"미아": "Mia",
"미아사거리": "Miasageori",
"바로 가기": "Shortcuts",
"반월": "Banwol",
"반포": "Banpo",
"발산": "Balsan",
"방배": "Bangbae",
"방이": "Bangi",
"방학": "Banghak",
"방화": "Banghwa",
"배방": "Baebang",
"백석": "Baekseok",
"백운": "Baegun",
"버티고개": "Beotigogae",
"범계": "Beomgye",
"병점": "Byeongjeom",
"보라매": "Boramae",
"보문": "Bomun",
"보산": "Bosan",
"복정": "Bokjeong",
"봉명": "Bongmyeong",
"봉은사": "Bongeunsa",
"봉천": "Bongcheon",
"봉화산": "Bonghwasan",
"부개": "Bugae",
"부천": "Bucheon",
"부천시청": "Bucheon City Hall",
"부천종합운동장": "Bucheon Stadium",
"부평": "Bupyeong",
"부평구청": "Bupyeong-gu Office",
"불광": "Bulgwang",
"사가정": "Sagajeong",
"사당": "Sadang",
"사평": "Sapyeong",
"산본": "Sanbon",
"산성": "Sanseong",
"삼각지": "Samgakji",
"삼산체육관": "Samsan Gymnasium",
"삼성": "Samseong",
"삼성중앙": "Samseong Jungang",
"삼송": "Samsong",
"삼전": "Samjeon",
"상계": "Sanggye",
"상도": "Sangdo",
"상동": "Sang-dong",
"상록수": "Sangnoksu",
"상봉": "Sangbong",
"상수": "Sangsu",
"상왕십리": "Sangwangsimni",
"상월곡": "Sangwolgok",
"상일동": "Sangil-dong",
"상행": "upbound",
"상행·내선 (종착역 방향)": "Upbound / inner loop (towards the terminus)",
"새절": "Saejeol",
"샛강": "Saetgang",
"서대문": "Seodaemun",
"서동탄": "Seodongtal",
"서울": "Seoul",
"서울 지하철 노선도와 열차 위치": "Seoul subway line map and train positions",
"서울 지하철 실시간 열차 위치": "Seoul subway live train positions",
"서울대입구": "Seoul Nat'l Univ.",
"서울역": "Seoul Station",
"서정리": "Seojeong-ri",
"서초": "Seocho",
"석계": "Seokgye",
"석수": "Seoksu",
"석촌": "Seokchon",
"석촌고분": "Seokchon Gobun",
"선릉": "Seolleung",
"선바위": "Seonbawi",
"선유도": "Seonyudo",
"선정릉": "Seonjeongneung",
"성균관대": "Sungkyunkwan Univ.",
"성수": "Seongsu",
"성신여대입구": "Sungshin Women's Univ.",
"성환": "Seonghwan",
"세류": "Seryu",
"세마": "sema",
"소사": "Sosa",
"소요 시간": "Travel time",
"소요산": "Soyosan",
"속도": "Speed",
"송내": "Songnae",
"송정": "Songjeong",
"송창기 · 기록관리 × AI": "Song Chang-gi · records × AI",
"송탄": "Songtan",
"송파": "Songpa",
"송파나루": "Songpanaru",
"수락산": "Suraksan",
"수리산": "Surisan",
"수서": "Suseo",
"수원": "Suwon",
"수유": "Suyu",
"수진": "Sujin",
"숙대입구": "Sookmyung Women's Univ.",
"숭실대입구": "Soongsil Univ.",
"시뮬레이션": "simulation",
"시청": "City Hall",
"신금호": "Singeumho",
"신길": "Singil",
"신길온천": "Singil oncheon",
"신논현": "Sinnonhyeon",
"신답": "Sindap",
"신당": "Sindang",
"신대방": "Sindaebang",
"신대방삼거리": "Sindaebangsamgeori",
"신도림": "Sindorim",
"신림": "Sillim",
"신목동": "Sinmokdong",
"신반포": "Sinbanpo",
"신방화": "Sinbanghwa",
"신사": "Sinsa",
"신설동": "Sinseol-dong",
"신용산": "Sinyongsan",
"신이문": "Sinimun",
"신정": "Sinjeong",
"신정네거리": "Sinjeongnegeori",
"신중동": "Sinjung-dong",
"신창": "Sinchang",
"신천": "Sincheon",
"신촌": "Sinchon",
"신풍": "Sinpung",
"신흥": "Sinheung",
"실시간 열차": "Live trains",
"실시간 열차 위치에서 이어가기": "Continue from live train positions",
"실좌표 노선 데이터": "Real-coordinate line data",
"실측 위치도": "Real-coordinate map",
"쌍문": "Ssangmun",
"쌍용(나사렛대)": "Ssangyong(Korea Nazarene University)",
"아산": "Asan",
"아차산": "Achasan",
"아현": "Ahyeon",
"안국": "Anguk",
"안산": "Ansan",
"안암": "Anam",
"안양": "Anyang",
"암사": "Amsa",
"압구정": "Apgujeong",
"애오개": "Aeogae",
"약수": "Yaksu",
"양재": "Yangjae",
"양주": "Yangju",
"양천구청": "Yangcheon-gu Office",
"양천향교": "Yangcheon Hyanggyo",
"양평": "Yangpyeong",
"어린이대공원": "Children's  Grand Park",
"언주": "Eonju",
"여의나루": "Yeouinaru",
"여의도": "Yeouido",
"여행 모드": "Travel mode",
"여행 시작": "Start journey",
"여행 중인 열차": "Trains on this journey",
"역 ·": "stations ·",
"역 찾기": "Find a station",
"역곡": "Yeokgok",
"역삼": "Yeoksam",
"역촌": "Yeokchon",
"연신내": "Yeonsinnae",
"열차 목록 호선": "Train list line",
"열차 위치는 배포 방식에 따라 시뮬레이션이거나 25초 캐시된 실시간입니다. 화면 상단 배지가 현재 모드를 표시합니다.": "Depending on how the site is deployed, train positions are either simulated or live with a 25-second cache. The badge at the top shows the current mode.",
"열차 위치는 시뮬레이션입니다. 서울시 API는 HTTP 전용이라 HTTPS 사이트에서 직접 부를 수 없어, 서버리스 프록시를 붙였을 때만 실시간으로 바뀝니다(README 3절).": "Train positions are simulated. The Seoul API is HTTP-only, so an HTTPS site cannot call it directly; the board turns live only when a serverless proxy is attached (README, section 3).",
"열차 현황": "Trains",
"염창": "Yeomchang",
"영등포": "Yeongdeungpo",
"영등포구청": "Yeongdeungpo-gu Office",
"영등포시장": "Yeongdeungpo Market",
"예: 서울역, 강남": "e.g. Seoul Station, Gangnam",
"오금": "Ogeum",
"오류동": "Oryu-dong",
"오목교": "Omokgyo",
"오산": "Osan",
"오산대": "osandae",
"오이도": "Oido",
"옥수": "Oksu",
"온수": "Onsu",
"온양온천": "Onyang oncheon",
"올림픽공원": "Olympic Park",
"왕십리": "Wangsimni",
"외대앞": "Hankuk Univ. of Foreign Studies",
"용답": "Yongdap",
"용두": "Yongdu",
"용마산": "Yongmasan",
"용산": "Yongsan",
"우장산": "Ujangsan",
"원당": "Wondang",
"원흥": "Wonheung",
"월계": "Wolgye",
"월곡": "Wolgok",
"월드컵경기장": "World Cup Stadium",
"은 HTTP 전용이라 HTTPS 페이지에서 직접 호출이 차단됩니다. 저장소의": " is HTTP-only, so direct calls from an HTTPS page are blocked. The repository's",
"을지로3가": "Euljiro 3(sam)-ga",
"을지로4가": "Euljiro 4(sa)-ga",
"을지로입구": "Euljiro 1(il)-ga",
"응암": "Eungam",
"의왕": "Uiwang",
"의정부": "Uijeongbu",
"이 화면이 하는 일": "What this screen does",
"이대": "Ewha Womans Univ.",
"이어서 분석": "Continue analysis",
"이촌": "Ichon",
"이태원": "Itaewon",
"인덕원": "Indeogwon",
"인천": "Incheon",
"일원": "Irwon",
"읽는 법": "How to read it",
"잠실": "Jamsil",
"잠실나루": "Jamsillaru",
"잠원": "Jamwon",
"장승배기": "Jangseungbaegi",
"장암": "Jangam",
"장지": "Jangji",
"장한평": "Janghanpyeong",
"저장소": "Repository",
"저장소 ↗": "Repository ↗",
"전체": "All",
"전체 노선 보기": "Show all lines",
"정발산": "Jeongbalsan",
"정부과천청사": "Government complex Gwacheon",
"정왕": "Jeongwang",
"정지": "Stop",
"제기동": "Jegi-dong",
"제물포": "Jemulpo",
"제품군": "Suite",
"종각": "Jonggak Station",
"종로3가": "Jongno 3(sam)-ga",
"종로5가": "Jongno 5(o)-ga",
"종합운동장": "Sports Complex",
"좌표는 공개 역 좌표(2015 스냅샷 + 9호선 3단계)로 그린 실측 위치도입니다. 노선도식 도식도가 아니어서 역 간격이 실제 거리와 같습니다. 확대하면 역 이름이 함께 나옵니다.": "Station coordinates are drawn from public data (2015 snapshot plus line 9 phase 3), so this is a true-scale map rather than a schematic: spacing between stations matches real distance. Zoom in and the station names appear.",
"주안": "Juan",
"주엽": "Juyeop",
"주요 페이지": "Main pages",
"중계": "Junggye",
"중곡": "Junggok",
"중동": "Jung-dong",
"중앙": "Jungang",
"중앙보훈병원": "Jungangbohun Hospital",
"중화": "Junghwa",
"증미": "Jeungmi",
"증산": "Jeungsan",
"지도로 바로 가기": "Jump to the map",
"지제": "지제",
"지제 진입": "Jije · arriving",
"지축": "Jichuk",
"지행": "Jihaeng",
"직산": "Jiksan",
"진위": "진위",
"진위 · 1호선": "Jinwi · Line 1",
"창동": "Chang-dong",
"창신": "Changsin",
"천안": "Cheonan",
"천왕": "Cheonwang",
"천호": "Cheonho",
"철산": "Cheolsan",
"청구": "Cheonggu",
"청담": "Cheongdam",
"청량리": "Cheongnyangni",
"초지": "Choji",
"총신대입구(이수)": "Chongshin Univ.",
"축소": "Zoom out",
"춘의": "Chunui",
"출발역": "From",
"출발역과 도착역 바꾸기": "Swap origin and destination",
"출발역과 도착역을 고르면 경로·환승·예상 시간이 나옵니다.": "Pick an origin and a destination to get the route, transfers and estimated time.",
"충무로": "Chungmuro",
"충정로": "Chungjeongno",
"태릉입구": "Taereung",
"평촌": "Pyeongchon",
"평택": "Pyeongtaek",
"하계": "Hagye",
"하행": "downbound",
"하행·외선": "Downbound / outer loop",
"학동": "Hak-dong",
"학여울": "Hangnyeoul",
"한강진": "Hangangjin",
"한대앞": "Handaeap",
"한성대입구": "Hansung Univ.",
"한성백제": "Hanseong Baekje",
"한양대": "Hanyang Univ.",
"합정": "Hapjeong",
"행당": "Haengdang",
"혜화": "Hyehwa",
"호선 표시": "Show lines",
"홍대입구": "Hongik Univ.",
"홍제": "Hongje",
"화곡": "Hwagok",
"화랑대": "Hwarangdae",
"화서": "Hwaseo",
"화정": "Hwajeong",
"확대": "Zoom in",
"환승역(2개 이상 노선)": "Interchange (2 or more lines)",
"회기": "Hoegi",
"회룡": "Hoeryong",
"회현": "Hoehyeon",
"효창공원앞": "Hyochang park",
"흑석": "Heukseok",
"📈 수요·탄력성 곡면 ↗": "📈 Demand & elasticity surface ↗",
"🔗 이 여정 링크 복사": "🔗 Copy this journey link",
"🔗 이어서": "🔗 Continue",
"🗺️ 지역 단위 사업 검색 ↗": "🗺️ Regional-level project search ↗"
};
  var RULES = [["^(.+?) · ([0-9])·([0-9])·([0-9])호선 환승$", "", "$1 · transfer to Lines $2, $3 & $4", "map"], ["^(.+?) · ([0-9])·([0-9])호선 환승$", "", "$1 · transfer to Lines $2 & $3", "map"], ["^(.+?) · ([0-9])호선 환승$", "", "$1 · transfer to Line $2", "map"], ["^(.+?) · ([0-9])호선$", "", "$1 · Line $2", "map"], ["^(.+?) 진입$", "", "$1 · arriving", "map"], ["^(.+?) 출발$", "", "$1 · departing", "map"], ["^(.+?)역$", "", "$1 Station", "map"], ["^([0-9])호선 (상행|하행)$", "", "Line $1 · $2", "map"], ["^(.+?) (상행|하행)$", "", "$1 · $2", "map"], ["^([0-9])호선$", "", "Line $1"], ["^([0-9]+)대$", "", "$1 trains"], ["^([0-9]+)분$", "", "$1 min"], ["9개 호선 · ([0-9]+)역 · ([0-9]+)km", "", "9 lines · $1 stations · $2 km"], ["([0-9]+)호선 ([0-9]+)정거장", "g", "Line $1 · $2 stops"], ["([0-9]+)호선", "g", "Line $1"], ["예상 ([0-9]+)분", "g", "about $1 min"], ["환승 ([0-9]+)회", "g", "$1 transfers"]];
  var TITLE_EN = "Seoul Subway live train positions | 9 lines, 435 stations on one screen";
  var META_EN = {"description": "A dashboard of all 435 stations on Seoul Metro lines 1–9, drawn on their real coordinates, with train markers, a departure-to-arrival travel animation and a first-person view.", "og:title": "Seoul Subway live train positions — 9 lines, 435 stations", "og:description": "Real coordinates, train positions, travel animation and a first-person view for lines 1–9.", "og:locale": "en_US"};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var theme = ds.theme || 'light';
  var slotSel = ds.slot || '';
  var LS_KEY = ds.ls || 'pickle-lang';

  var params;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function stored() {
    try {
      var v = localStorage.getItem(LS_KEY);
      return v === 'ko' || v === 'en' ? v : '';
    } catch (e) { return ''; }
  }
  function remember(l) { try { localStorage.setItem(LS_KEY, l); } catch (e) {} }

  function detect() {
    var p = params && String(params.get('lang') || '').toLowerCase();
    if (p === 'ko' || p === 'en') return { lang: p, source: 'url' };
    var s = stored();
    if (s) return { lang: s, source: 'stored' };
    try {
      var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      var nl = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || /^ko\b/.test(nl) || /^ko-/.test(nl)) return { lang: 'ko', source: 'auto' };
    } catch (e) {}
    return { lang: 'en', source: 'auto' };
  }

  var pick = detect();
  var isEN = pick.lang === 'en';

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    /* the DOM may use non-breaking spaces; rules are written with plain ones */
    s = String(s).replace(/[\u00a0\u2007\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else if (fmt === 'map') {
          /* replacement $n pulls capture n through the dictionary (station names…) */
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function () {
            var caps = Array.prototype.slice.call(arguments, 1, -2);
            return String(r[2]).replace(/\$(\d)/g, function (_, d) {
              var g = caps[Number(d) - 1];
              if (g == null) return '';
              var t = lookup(g);
              return t != null ? t : g;
            });
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null && t !== v) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var p = n.parentElement;
      if (p && p.closest('script,style,noscript')) continue;
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      var node = jobs[i][0], val;
      if (jobs[i][2]) {
        var raw = node.nodeValue;
        var lead = (raw.match(/^\s*/) || [''])[0];
        var trail = (raw.match(/\s*$/) || [''])[0];
        val = lead + jobs[i][1] + trail;
      } else {
        val = jobs[i][1];
      }
      /* writing the same text back would still queue a mutation and spin the observer */
      if (val !== node.nodeValue) node.nodeValue = val;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Interactive or media descendants are never replaced unless the EN edition carries
     its own matching markup, so links, buttons, images and players keep working. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      /* never throw away ids, tables, lists, lists of charts or media — the page's own
         scripts look these up after load */
      if (el.querySelector('[id],table,ul,ol,svg,canvas,pre,img,video,iframe,audio,input,select,textarea')
          && t.indexOf('id=') < 0) continue;
      /* idempotent: a translation that still holds Korean (a source filename, a hanja cell)
         must not be re-applied on every pass, or the observer would spin forever */
      if (el.getAttribute('data-ls-en') === t) continue;
      el.setAttribute('data-ls-en', t);
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  function applyAll() {
    applyBlocks(document.body);
    applyTextNodes(document.body);
    applyAttrs(document.body);
    setMeta();
    document.documentElement.lang = 'en';
    document.documentElement.setAttribute('data-lang', 'en');
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.30);--ls-hover:rgba(255,255,255,.12);--ls-on:rgba(255,255,255,.18)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.86);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.32);' +
    '--ls-hover:rgba(255,255,255,.14);--ls-on:rgba(255,255,255,.22);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.92);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.18);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '#ls-fixed{box-sizing:border-box}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(lang) {
    var u;
    try { u = new URL(location.href); } catch (e) { return lang === 'en' ? '?lang=en' : '?lang=ko'; }
    u.searchParams.set('lang', lang);
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set-lang="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set-lang="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' hreflang="' + (isEN ? 'ko' : 'en') + '" data-set-lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' + (isEN ? 'KO' : 'EN') + '</a>';

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }
    if (host) host.appendChild(box);
    else { box.id = 'ls-fixed'; document.body.appendChild(box); }

    box.addEventListener('click', function (ev) {
      var a = ev.target.closest ? ev.target.closest('[data-set-lang]') : null;
      if (a) remember(a.getAttribute('data-set-lang'));
    });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    /* run as soon as the page rewrites itself (live dashboards redraw every tick), but
       never re-enter from our own edits */
    /* Re-apply from a macrotask, never from a microtask: a page that redraws itself must be
       allowed to paint, and a cheap periodic sweep covers live dashboards that rewrite text
       between mutations. */
    var timer = null;
    function pass() {
      timer = null;
      try { applyAll(); } catch (e) { /* noop */ }
    }
    var eager = ds.eager === '1';
    var raf = null;
    function schedule() {
      if (eager) {
        /* a dashboard that redraws every second: translate just before the next paint, so the
           Korean frame never reaches the screen and the observer cannot spin on itself */
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          try { applyAll(); } catch (e) { /* noop */ }
        });
        return;
      }
      if (!timer) timer = setTimeout(pass, 0);
    }
    var obs = new MutationObserver(schedule);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    var sweeps = 0;
    var sweep = setInterval(function () {
      pass();
      if (++sweeps > 60) clearInterval(sweep);   /* ~9 s of cover for live redraws */
    }, 150);
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__lsPick = pick;
})();
