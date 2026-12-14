/**
 * "?" товчны тайлбар — хуудас бүр хэрхэн ажилладаг.
 * Түлхүүр нь route-ийн зам (төгсгөлийн "/"-гүй). Шинэ хуудас нэмбэл энд тайлбарыг нь нэмнэ.
 */
export interface PageHelp {
  title: string
  /** Хуудас юунд зориулагдсан, 1–2 өгүүлбэр */
  summary: string
  /** Ажлын дараалал (алхам алхмаар) */
  steps?: string[]
  sections?: { title: string; items: string[] }[]
  /** Анхаарах зүйлс */
  notes?: string[]
  /** false = жагсаалт биш хуудас (нийтлэг жагсаалтын тайлбарыг харуулахгүй) */
  list?: boolean
  /** The agency portal is in English; the panel's own headings follow (default: Mongolian) */
  lang?: 'en'
}

/** Жагсаалт хуудсуудад нийтлэг үйлдлүүд */
export const COMMON_LIST_HELP: string[] = [
  'Дээд талын хайлтын талбараар шүүнэ, хажуугийн шүүлтүүрээр (Status, Cabin г.м) нарийсгана.',
  'Мөрийн баруун талын харандаа дүрс — засах, хогийн сав дүрс — устгах (устгасныг буцаах боломжгүй).',
  '“Export” товч одоогийн жагсаалтыг Excel файлаар татна, “Refresh” шинэчилнэ.',
  'Баганын гарчиг дээр дарж эрэмбэлнэ.',
]

export const COMMON_LIST_HELP_EN: string[] = [
  'Type in the search box at the top; narrow the list with the filters beside it.',
  '“Export” downloads the list as an Excel file, “Refresh” loads it again.',
]

const FLIGHT_STATUSES =
  'Нислэгийн төлөв: Scheduled → Check-in open → Check-in closed → Gate closed → Departed. Departed болохоос өмнө ямар ч үед Cancelled болгож болно.'

export const PAGE_HELP: Record<string, PageHelp> = {
  '/': {
    list: false,
    title: 'Dashboard',
    summary: 'Өнөөдрийн нислэг, зорчигч, борлуулалтын товч үзүүлэлт.',
    sections: [
      {
        title: 'Дээд талын картууд',
        items: [
          'Flights today / Passengers today — өнөөдөр хөөрөх нислэг ба зорчигчийн тоо.',
          'Check-in open — яг одоо бүртгэл нээлттэй нислэг.',
          'Bookings / Sales (7 days) — сүүлийн 7 хоногийн захиалга ба борлуулалт.',
          'Load factor today — өнөөдрийн нислэгүүдийн дүүргэлт (зорчигч / суудал).',
        ],
      },
      {
        title: 'Графикууд',
        items: [
          'Сүүлийн 14 хоногийн өдөр тутмын захиалга, зорчигч.',
          'Online check-in хийсэн зорчигчийн эзлэх хувь.',
        ],
      },
    ],
    notes: [
      'Тоонууд таны эрхийн хүрээнд (агаарын компани / станц) байгаа нислэгээр тооцогдоно.',
    ],
  },

  '/agency/quotas': {
    lang: 'en',
    title: 'My quotas',
    summary:
      'The seats the airline gave your agency. Enter your passengers here and create the booking (PNR).',
    steps: [
      'Pick Upcoming, Departed, Cancelled or Schedule changed, then find the flight by number or route.',
      'Press “Add passengers”. The seats left are shown at the top of the window.',
      'Enter a passport number and press “Search” to fill in a passenger booked before.',
      '“Add another passenger” puts more passengers on the same PNR.',
      'Enter a contact phone (required) and email, then save.',
      '“Passengers” lists everyone booked on the quota.',
    ],
    sections: [
      {
        title: 'Rules',
        items: [
          'An infant (under 2) takes no seat and does not count against the quota.',
          'On international flights the passport must be valid for at least 6 months after the flight.',
          'The same passport cannot be booked twice on one flight.',
          'No passengers can be added after the names deadline, or once check-in is open.',
        ],
      },
    ],
    notes: [
      'When a quota is full, passengers go on the waitlist only if the quota allows one.',
    ],
  },

  '/agency/search': {
    lang: 'en',
    list: false,
    title: 'Hold seats',
    summary:
      'Pick a date to see the seats left on the flights given to your agency, then hold seats or enter names at once.',
    steps: [
      'Pick a date (the arrows move one day).',
      'Each flight card shows the seats left and the price per cabin and fare.',
      '“Hold seats” keeps the seats for the cabin, fare and number you choose. Nothing is charged.',
      '“Enter names now” books the passengers without a hold.',
    ],
    notes: [
      'Held seats stay yours until the names deadline; nobody else can sell them.',
      'A hold ends when the names deadline passes.',
    ],
  },
  '/agency/holds': {
    lang: 'en',
    list: false,
    title: 'Holds',
    summary: 'Seats on hold. Enter the passenger names here to ticket them.',
    steps: [
      '“Enter names” on a row adds the passengers; the cabin and fare are the ones of the hold.',
      'Ticketing charges the price (fare + tax) to your account. Without enough balance no ticket is issued.',
      '“Cancel” releases the seats without names; named passengers stay.',
    ],
  },
  '/agency/account': {
    lang: 'en',
    list: false,
    title: 'My account',
    summary: 'Your prepaid account with each airline and its transactions.',
    notes: [
      'Ticketing charges the account; cancelling a passenger refunds the full amount.',
      'The airline tops up the account. Where no account is open yet, tickets are issued without a balance.',
    ],
  },
  // shown to agency administrators on /access/users
  '/agency/users': {
    lang: 'en',
    title: 'Agents',
    summary: 'The people of your agency who can sign in.',
    steps: [
      '“Create user” — name, email, phone, role and password (at least 8 characters).',
      'Agency Admin manages the agency’s users; Ticketing Agent books and tickets.',
      'Switch “Active” off to stop a person from signing in.',
    ],
  },
  '/company/agency-accounts': {
    list: false,
    title: 'Agency accounts',
    summary: 'Гэрээтэй агентлаг бүрийн урьдчилсан төлбөрийн үлдэгдэл. Цэнэглэх, тохируулах, гүйлгээ харах.',
    steps: [
      '“Цэнэглэх” — дүн, тайлбар (жишээ нь банкны гүйлгээний дугаар) оруулна. Эхний цэнэглэлтээр данс нээгдэнэ.',
      '“Тохируулга (±)” — алдааг засах эсвэл буцааж авах; үлдэгдэл тэгээс бага болохгүй.',
      '“Гүйлгээ” — цэнэглэлт, тийз, буцаалтын түүх.',
    ],
    notes: [
      'Данс нээгдсэний дараа агентлагийн тийз бүр үлдэгдлээс хасагдана; хүрэлцэхгүй бол тийз бичигдэхгүй.',
      'Данс нээгээгүй агентлаг өмнөх шигээ үлдэгдэлгүйгээр зарна.',
    ],
  },
  '/fleet/aircraft': {
    title: 'Fleets',
    summary:
      'Агаарын компанийн онгоцны бүртгэл — регистр, төрөл, суудлын тохиргоо.',
    steps: [
      '“Create aircraft” дарж регистр (жишээ: JU-1234), төрөл, суудлын тохиргоо (C8Y48 г.м) оруулна.',
      'Total seats — нийт суудал. Квот олгоход нислэгийн боломжит суудлыг үүгээр тооцно.',
      'Max infants — нэг нислэгт авч болох нярайн дээд тоо. Хоосон бол хязгааргүй.',
      'Дараа нь “Seatmap” хуудсанд суудлын зургийг үүсгэнэ.',
    ],
    notes: [
      'Нислэгт ашиглагдаж байгаа онгоцыг устгахын оронд “Active”-ийг арилгана.',
    ],
  },

  '/fleet/seat-maps': {
    list: false,
    title: 'Seatmap',
    summary:
      'Онгоц бүрийн суудлын зураг. Эгнээний блокоор (row block) зүүн / дунд / баруун талын суудлын үсэг, cabin, бүсийг тодорхойлно.',
    steps: [
      'Онгоцоо сонгоно.',
      '“Add seat configuration” дарж эгнээний эхлэл ба төгсгөл (Row start / Row end) оруулна.',
      'Left / Mid / Right seats — тухайн талын суудлын үсэг (жишээ: ABC, DEF). Нарийн биетэй онгоцонд Mid хоосон.',
      'Cabin (F/C/W/Y) ба Zone (A, B, C …) сонгоно. Zone нь автомат суудал оноох ба online check-in-ий бүсийн дүрэмд ашиглагдана.',
      'Exit rows — яаралтай гарцын эгнээ (жишээ: 14, 15). Эдгээр суудлыг online check-in-д сонгох боломжгүй.',
    ],
    notes: ['Эгнээний блокууд давхцаж болохгүй.'],
  },

  '/operations/flights': {
    title: 'All flights',
    summary:
      'Бүх огноотой нислэг нэг дор — нэг бүрчлэн үүсгэсэн (Single) болон давтамжит нислэгээс (Series) үүссэн.',
    steps: [
      '“Create flight” дарж нислэгийн дугаар, агаарын компани, онгоц, чиглэл (From / To), хөөрөх / буух цаг оруулна.',
      'Terminal, Gate-ийг дараа нь Flight manager-ээс ч өөрчилж болно.',
      'Хайлт: нислэгийн дугаар, чиглэлийн IATA (UBN, PQC), онгоцны бүртгэл (JU-1001). Source шүүлтээр Single / Series ялгана, огнооны хүрээгээ сонгоно (default: энэ сар).',
    ],
    sections: [{ title: 'Төлөв', items: [FLIGHT_STATUSES] }],
    notes: [
      'Цагийг тухайн нисэх буудлын орон нутгийн цагаар оруулна (буудлын timezone-оор UTC руу хөрвүүлнэ).',
      'Зорчигчтой нислэгийг устгах боломжгүй — Flight manager-ээс цуцална. Агентлагийн квоттой бол эхлээд квотыг устгана.',
      'Check-in хийсэн / онгоцонд суусан зорчигчтой эсвэл ачаа бүртгэсэн нислэгийн цаг, өдөр, онгоц, чиглэл, дугаар, төрлийг өөрчлөх боломжгүй (🔒). Terminal, Gate-ийг өөрчилж болно. Role-д “Change the schedule after check-in” эрхтэй хэрэглэгч л өөрчилнө.',
    ],
  },

  '/operations/flight-series': {
    title: 'Frequency-based flight',
    summary:
      'Долоо хоногийн давтамжит нислэг. Сонгосон гарагууд дээр тодорхой хугацаанд огноотой нислэгүүдийг автоматаар үүсгэнэ.',
    steps: [
      '“Create series” дарна.',
      'Нислэгийн дугаар, онгоц, чиглэл, хөөрөх / буух цаг (HH:mm) оруулна.',
      'Days — нислэг үйлдэх гарагуудаа товчоор сонгоно.',
      'Valid from / Valid to — хугацаа. Хадгалахад тухайн хугацааны нислэгүүд “All flights” хуудсанд үүснэ.',
    ],
    notes: [
      'Series-ийн нэг нислэгийг цуцлах / өөрчлөх: “All flights” хуудаснаас тухайн нислэгийг нээж засна эсвэл Flight manager-ээс цуцална. Гараар өөрчилсөн (Series · edited) болон цуцлагдсан нислэгийг series-ийг дахин хадгалахад дарж бичихгүй.',
      'Series-ийг засахад нислэгүүд дахин үүснэ, гэхдээ зорчигчтой нислэгүүд хадгалагдана.',
      'Цагийг хөөрөх буудлын орон нутгийн цагаар оруулна.',
    ],
  },

  '/operations/allocations': {
    title: 'Assign quota to agency',
    summary:
      'Агентлагт нислэг (эсвэл явах-буцах хос нислэг) дээр суудлын квот олгох.',
    steps: [
      '“Create quota” дарна.',
      'Agency, Outbound flight сонгоно. Явах-буцах бол Return flight-ийг сонгоно (нэг чиглэл бол “One way”).',
      'Seats — нийт суудал. “Of which business (C)” — үүнээс бизнес cabin-д хэд байх. Үлдсэн нь Economy (Y).',
      'Names deadline — агентлаг нэрсээ оруулах эцсийн өдөр.',
      'Allow waitlist — квот дүүрсний дараа зорчигчийг хүлээлгийн жагсаалтад авах эсэх.',
    ],
    sections: [
      {
        title: 'Дүрэм',
        items: [
          'Агентлаг тухайн агаарын компанитай идэвхтэй гэрээтэй байх ёстой (“Agents permission” хуудас).',
          'Квот нь нислэгийн үлдсэн суудлаас их байж болохгүй (бусад квот ба шууд борлуулалтыг хассан).',
          'Аль хэдийн зарсан тооноос бага болгож болохгүй. Зорчигчтой квотыг устгах боломжгүй.',
          'Нярай квотын суудал эзлэхгүй.',
          '“Sold / Quota” багана — зарагдсан / нийт суудал.',
        ],
      },
      {
        title: 'Fixed + Pool (Distribute)',
        items: [
          'Fixed — суудлыг нислэгээс хасаж тухайн агентлагт өгнө (жишээ нь A: C 4, Y 10).',
          'Pool — сонгосон агентлагууд үлдсэн суудлыг (жишээ нь C 4, Y 82) дундаа зарна.',
          'Published — үнэ Fare settings-ээс автоматаар гарна (fare family, advance booking, stay, combination, татвар). Pool дээр booking class-ийн лимит мөн үйлчилнэ.',
          'Fixed квотын борлуулалт booking class-ийн лимитээс хасагдахгүй.',
          'Names deadline өнгөрөхөд fixed квотын зарагдаагүй суудал pool болон шууд борлуулалт руу автоматаар буцна.',
          '“Apply to every flight of this series” — нэг хуваарийн бүх нислэгт огнооны хооронд ижил хуваарилалт хийнэ; боломжгүй нислэгийг алгасаад жагсаана.',
        ],
      },
    ],
    notes: ['Квотыг засахад өмнө тохируулсан fare quota-ууд хадгалагдана. Published үнэтэй квотод fare quota байхгүй.'],
  },

  '/operations/flight-load': {
    title: 'Flight load',
    summary:
      'Нислэг бүрийн ачаалал — захиалсан (booked), бүртгүүлсэн (checked in), онгоцонд суусан (boarded) зорчигч.',
    steps: [
      'Нислэгээ хайх эсвэл Status-аар шүүнэ.',
      'Нислэг дээр дарвал тухайн нислэгийн зорчигчдын дэлгэрэнгүй жагсаалт гарна.',
    ],
  },

  '/dcs/flight-manager': {
    title: 'Flight Manager',
    summary:
      'Нислэгийн үйл ажиллагааг удирдах — бүртгэл нээх / хаах, gate, ETD, gate agent, хөөрсөн цаг, саатал, цуцлалт.',
    steps: [
      'Нислэгийн мөрөн дээрх “Manage” товчийг дарна.',
      'Gate & ETD — gate дугаар ба хөөрөх тооцоот цагийг оруулаад “Update”.',
      'Gate users & online check-in — boarding хийх ажилтнууд (gate agent)-ыг сонгож, online check-in-ийг нээх / хаагаад “Save gate users”.',
      'Check-in & gate — “Open check-in” → “Close check-in” → “Close gate” дарааллаар.',
      'Нислэг хөөрсний дараа “Close flight and time” хэсэгт OBT (off-block), TT (takeoff), ET (буух тооцоот цаг), саатлын шалтгааныг оруулаад “Close flight (departed)”.',
    ],
    sections: [
      { title: 'Төлөв', items: [FLIGHT_STATUSES] },
      {
        title: 'Анхаарах',
        items: [
          'Gate agent зөвхөн өөрт оноогдсон нислэгийг gate апп дээр харна.',
          'Departed болоход онгоцонд суусан зорчигчид “flown” төлөвт шилжинэ.',
          'Нислэг цуцлахад шалтгаан заавал бичнэ. Gate хаагдсан, хөөрсөн нислэгийг цуцлах боломжгүй.',
          'Бүртгэлийг андуурч нээсэн бол “Back to scheduled” дарж нислэгийг Scheduled төлөвт буцаана — агентууд дахин зорчигч бүртгэж чадна. Нэг ч зорчигч check-in хийгээгүй, ачаа бүртгээгүй үед л боломжтой (эрх: Reopen closed flights).',
          '“Flight Reopen” нь хаагдсан нислэгийн бүртгэлийг дахин нээнэ (Check-in open), цуцлагдсан нислэгийг Scheduled болгоно.',
        ],
      },
    ],
  },

  '/dcs/seat-block': {
    list: false,
    title: 'Seat Block',
    summary:
      'Нислэгийн тодорхой суудлыг хаах (багийн амралт, жин-тэнцвэр, VIP). Хаасан суудлыг бүртгэлийн ажилтан ч, online check-in ч оноох боломжгүй.',
    steps: [
      'Дээрээс нислэгээ сонгоно (зөвхөн удахгүй хөөрөх нислэгүүд).',
      'Суудлын зураг дээр хаах / нээх суудлуудаа дарж сонгоно.',
      '“Block selected” — сонгосон суудлыг хаана. “Release selected” — нээнэ.',
    ],
    notes: ['Зорчигч сууж байгаа суудлыг хаах боломжгүй.'],
  },

  '/dcs/manifest': {
    list: false,
    title: 'Manifest',
    summary:
      'Нислэгийн бүртгүүлсэн зорчигчдын жагсаалт, бүсийн ачаалал, ачаа тээш.',
    steps: [
      'Нислэгээ сонгоно.',
      'Зорчигч, хүйс, хүүхэд, бүс тус бүрийн тоо, ачааны ширхэг ба кг харагдана.',
      '“Excel” — xlsx файлаар татна. “Print” — хэвлэнэ.',
    ],
  },

  '/dcs/activity-log': {
    title: 'DCS history log',
    summary:
      'Системд хийгдсэн бүх үйлдлийн түүх — check-in, суудал солих, ачаа, boarding, захиалга, админы өөрчлөлт.',
    steps: [
      'Channel-аар шүүнэ (DCS, Gate, Online, Agency, Admin г.м).',
      'Огнооны хүрээ сонгоно, хайлтаар үйлдэл, тайлбар, хэрэглэгч, IP-ээр хайна.',
      'Flight — нислэгийн дугаараар (MR105), Passenger — зорчигчийн нэр, PNR, паспортын дугаараар шүүнэ.',
    ],
    notes: [
      'Таны эрхийн хүрээнд байгаа нислэг ба ажилтнуудын үйлдэл л харагдана.',
    ],
  },

  '/company/airlines': {
    title: 'Company',
    summary:
      'FlightMode-д ажилладаг агаарын компаниуд — код, холбоо барих мэдээлэл, тасалбарын угтвар.',
    steps: [
      '“Create airline” дарж нэр, IATA (2 тэмдэгт), ICAO (3 тэмдэгт) код оруулна.',
      'Numeric code — 3 оронтой тоон код. Тасалбарын дугаар (13 орон) ба ачааны шошгоны дугаар үүгээр эхэлнэ.',
      'Currency — үнийн валют (MNT г.м).',
    ],
    notes: ['Numeric code-гүй бол тасалбарын дугаар ба ачааны шошго үүсэхгүй.'],
  },

  '/company/airports': {
    title: 'Airports',
    summary: 'Станц ба чиглэлийн нисэх буудлууд.',
    steps: [
      'IATA (3 тэмдэгт), ICAO код, нэр, хот, улсыг оруулна.',
      'Timezone (IANA) — жишээ: Asia/Ulaanbaatar. Нислэгийн цагийг орон нутгийн цагаар харуулахад ашиглана.',
    ],
    notes: [
      'Хоёр буудлын улс ижил бол дотоод нислэг, өөр бол олон улсын нислэг гэж үзэж паспортын дүрэм шалгана.',
      'Timezone буруу бол бүх нислэгийн цаг буруу харагдана.',
    ],
  },

  '/company/agencies': {
    title: 'Agencies',
    summary:
      'Квот худалдан борлуулдаг аялал жуулчлалын агентлагууд (портал ба partner API).',
    steps: [
      '“Create agency” дарж нэр, код, регистрийн дугаар, холбоо барих мэдээлэл оруулна.',
      'Partner API enabled — агентлаг өөрийн системээс API-гаар захиалга хийх эсэх.',
      'Агентлагийн хэрэглэгчдийг “Users” хуудсанд үүсгэж агентлагтай нь холбоно.',
      'Аль агаарын компанийг зарахыг “Agents permission” хуудсанд тохируулна.',
    ],
    notes: [
      'Идэвхгүй (Active-гүй) эсвэл API-гүй агентлаг partner API ашиглах боломжгүй.',
    ],
  },

  '/company/agency-access': {
    title: 'Agents permission',
    summary:
      'Агентлаг бүр аль агаарын компанийн суудлыг зарж болохыг тохируулна (Active / Inactive).',
    steps: [
      'Агентлагийн мөрөн дээр агаарын компани бүрийн сонголтыг асааж / унтраана.',
      'Өөрчлөлт шууд хадгалагдана.',
    ],
    notes: [
      'Inactive болгосон агентлаг квотоо харна, гэхдээ зорчигч нэмэх, засах, hold хийх, тийз бичих боломжгүй. Зорчигч цуцлах, hold чөлөөлөх боломжтой.',
      'Олгосон суудал нь агентлагт хэвээр үлдэнэ — буцааж авах бол “Distribute”-ээс бууруулна.',
      'Inactive эсвэл гэрээгүй агентлагт шинэ квот олгох боломжгүй.',
    ],
  },

  '/rules/checkin-hierarchy': {
    list: false,
    title: 'Check-in hierarchy',
    summary:
      'Онгоц бүрийн суудал оноох дараалал ба online check-in-ий бүсийн дүрэм.',
    sections: [
      {
        title: 'Load zones (online check-in)',
        items: [
          '“Add zone” — PAX seq min / max ба Zone оруулна.',
          'Нислэгийн зорчигчийн тоо “min”-д хүрэх үед тухайн бүс online check-in-д нээгдэнэ.',
          'Load zone огт байхгүй бол бүх бүс нээлттэй.',
          'A бүс (crew / тэнцвэр) online-д үргэлж хаалттай.',
        ],
      },
      {
        title: 'Check-in hierarchy (автомат суудал)',
        items: [
          '“Add hierarchy” — нэр ба бүсийн дараалал (жишээ: B, C, A) оруулна.',
          'Бүртгэлийн ажилтан суудал сонгоогүй үед систем энэ дарааллаар хамгийн түрүүний сул суудлыг өгнө.',
          '“Default profile” — онгоцны үндсэн дараалал.',
        ],
      },
    ],
  },

  '/rules/baggage-rules': {
    title: 'Baggage rules',
    summary:
      'Ачааны бүтээгдэхүүн — үнэгүй эрх, урьдчилан төлсөн (XBAG), илүүдэл (EBAG) ачаа.',
    steps: [
      '“Create baggage rule” — нэр, төрөл, cabin, ширхэг, жин (кг), SSR код, үнийг оруулна.',
      'Бүтээгдэхүүнийг нислэгт “Template” эсвэл “Shop items”-ээр холбоно.',
    ],
    sections: [
      {
        title: 'SSR кодын утга',
        items: [
          'FBAG — үнэгүй ачааны эрх, ширхгийн хязгааргүй. PNL ба e-ticket дээр энэ кг хэвлэгдэнэ.',
          'XBAG — урьдчилан төлсөн нэмэлт ачаа. Зорчигчид олгосон ширхгээр хязгаарлагдана.',
          'EBAG — илүүдэл ачаа, бүх жин илүүдэлд тооцогдоно.',
          'Бусад ширхгийн дүрэм — тухайн дүрмийн ширхгийн тоогоор хязгаарлагдана.',
        ],
      },
      {
        title: 'Limit by',
        items: [
          'By piece — ширхэг бүр “Kg per piece” үнэгүй, “Max pieces”-ээс илүү ширхэг авахгүй.',
          'By kg — бүх жин илүүдэлд тооцогдоно.',
          'Piece + kg — нэг зорчигчийн үнэгүй кг = Kg per piece × Free pieces, ширхгүүд энэ кг-ыг хуваана. Жишээ: 1 pc · 23 kg, Max pieces 2 → 2 ширхэг нийт 22 кг үнэгүй, үлдсэн 1 кг дараагийн ачаанд тооцогдоно.',
          'Илүүдэл ачааг counter дээр төлбөрийн (billing / transaction) дугаар эсвэл waive (шалтгаан, зөвшөөрсөн хүн)-гүйгээр авахгүй.',
        ],
      },
    ],
  },

  '/rules/seat-rules': {
    title: 'Seat rules',
    summary:
      'Төлбөртэй суудал — cabin, эгнээ, бүс эсвэл суудлын төрлөөр (цонх, коридор, дунд) үнэ тогтооно.',
    steps: [
      '“Create seat rule” — нэр, cabin, суудлын төрөл, эгнээ, бүс, үнийг оруулна.',
      'Priority position — хэд хэдэн дүрэм таарвал аль нь түрүүлэх.',
      'Дүрмийг нислэгт “Template” эсвэл “Shop items”-ээр холбоно.',
    ],
    notes: ['Суудлын төрөл заасан дүрэм ерөнхий дүрмээсээ түрүүлнэ.'],
  },

  '/rules/ssr': {
    title: 'SSR',
    summary:
      'Агаарын компанийн санал болгодог тусгай үйлчилгээ (WCHR, VGML г.м) — захиалга, бүртгэл, online check-in-д сонгоно.',
    steps: ['Код, ангилал, нэр, үнийг оруулна. Үнэ 0 бол үнэгүй.'],
    notes: ['Энд байхгүй SSR кодыг захиалгад оруулах боломжгүй.'],
  },

  '/rules/templates': {
    title: 'Template',
    summary:
      'Ачааны дүрэм, төлбөртэй суудал, online check-in-ий цонхыг багцалсан загвар. Олон нислэгт нэг дор хэрэглэнэ.',
    steps: [
      'Загвар үүсгэж ачааны дүрэм, суудлын үнэ, суудал оноох дараалал сонгоно.',
      'OCI opens / closes minutes — хөөрөхөөс хэдэн минутын өмнө online check-in нээгдэж / хаагдах.',
      'Загварыг “Shop items” хуудсанд нислэгүүдэд хэрэглэнэ.',
    ],
    notes: [
      'Загвар тодорхой онгоцонд зориулагдсан — өөр онгоцтой нислэгт хэрэглэх боломжгүй.',
    ],
  },

  '/rules/bag-tag': {
    title: 'Bag Tag Orientation',
    summary:
      'Ачааны шошгон дээр ямар талбар, ямар дарааллаар хэвлэгдэхийг тохируулна.',
    steps: [
      'Layout үүсгэж эсвэл засаж талбаруудын дарааллыг өөрчилнө.',
      'Урьдчилан харах хэсэг жишээ өгөгдлөөр харуулна. “Save layout” дарж хадгална.',
    ],
  },

  '/rules/flight-products': {
    title: 'Shop items',
    summary:
      'Нислэг бүрт ямар бүтээгдэхүүн байгааг харуулна — ачаа, төлбөртэй суудал, бүсийн дараалал, online check-in-ий цонх, хаасан суудал.',
    steps: [
      'Нислэгийн мөрөн дээрх “Apply template” товчийг дарна.',
      'Загвараа сонгоод “Apply” — загварын ачаа, суудлын үнэ, online check-in-ий тохиргоо нислэгт хуулагдана.',
    ],
    notes: [
      'Online check-in-ийг тухайн нислэг дээр тусад нь нээх / хаахыг Flight manager-ээс хийнэ.',
    ],
  },

  '/fare-settings/fare-families': {
    title: 'Fare Family',
    summary:
      'Fare family (жишээ нь BASIC, STANDARD, FLEX) — booking class-уудыг нэг нэрийн дор бүлэглэнэ.',
    steps: [
      '“Create fare family” — Code, нэр, тайлбар, Rank (харуулах дараалал)-ийг оруулна.',
      'Booking class-ийг fare family-д Booking Class - Fare Base хуудсанд booking class-ийг засахдаа хамааруулна.',
      'Жагсаалтын “Booking classes” багана тухайн family-д хамаарах booking class-уудыг харуулна.',
    ],
    notes: [
      'Fare family-г устгавал түүнд хамаарах booking class-ууд family-гүй болно.',
    ],
  },

  '/fare-settings/rbd-fare-class': {
    list: false,
    title: 'Booking Class - Fare Base',
    summary:
      'Cabin бүрийн захиалгын анги (Booking class / RBD), booking class бүрийн fare base, fare base бүрийн насны хөнгөлөлт.',
    steps: [
      '“Add Booking Class” — үсэг (Y, B, M…), Cabin, Rank (борлуулах дараалал), Fare family, Advance booking days, Upgrade, шаардлагатай бол Parent booking class-ийг оруулна.',
      'Booking class-ийн мөр дээр дарж (эсвэл “Select”) сонгоно — баруун хүснэгтэд түүний fare base-ууд гарна.',
      '“Add Fare Base” — Fare base (жишээ нь YOW), HK (баталгаатай) / SA (stand-by), OW / RT, Waitlist, Visible, Group fare, Min / Max stay (хоногоор)-ийг тохируулна.',
      'Fare base-ийн мөр дээр дарж (эсвэл “Fare discount”) хөнгөлөлтийн хүснэгтийг нээгээд “Add fare discount” — ADT / CHD / INF, нас, хөнгөлөлтийн %.',
    ],
    sections: [
      {
        title: 'Тооцоо',
        items: [
          'Зорчигчийн үнэ = үндсэн үнэ × (100 − хөнгөлөлт %) / 100.',
          'Зорчигчийн төрөл бүрт нэг л хөнгөлөлт (fare base-д дээд тал нь 3).',
          'Хөнгөлөлтгүй бол бүх зорчигч бүтэн үнэ төлнө.',
          'Group fare — бүлгийн захиалгын хамгийн бага / их зорчигчийн тоо (Group min / max).',
          'Advance booking days — нислэгээс дор хаяж хэдэн хоногийн өмнө захиалах ёстой (0 = хязгааргүй).',
          'Min / Max stay — RT-д буцах нислэг очих нислэгээс хэдэн хоногийн дараа байж болох (0 = хязгааргүй).',
          'Upgrade — тухайн booking class-ийг upgrade-д ашиглана.',
        ],
      },
    ],
    notes: [
      'Fare base эсвэл дэд booking class-тай booking class-ийг, мөн fare-д ашиглагдаж буй fare base-ийг устгах боломжгүй — оронд нь Active-ийг унтраана.',
    ],
  },

  '/fare-settings/combinations': {
    list: false,
    title: 'Combination Fare',
    summary:
      'Нэг аялалд (жишээ нь очих + буцах) хамт зарж болох fare base-уудын хос.',
    steps: [
      'Зүүн талын “Fare Base” жагсаалтаас нэгийг check хийнэ.',
      'Баруун талд бусад fare base-ууд гарна — хослуулах fare base-уудаа олноор нь check хийгээд “Add” дарна.',
      'Нэмэгдсэн хослолууд доод “Combinations” жагсаалтад гарна; зүүн талд fare base сонгосон үед зөвхөн түүний хослолууд харагдана.',
    ],
    notes: [
      'Хослол хоёр талдаа хүчинтэй (A ↔ B), аль хэдийн нэмэгдсэнийг баруун талд check хийсэн, идэвхгүй харуулна.',
    ],
  },

  '/fare-settings/fare-tax': {
    list: false,
    title: 'Fare + Fare Tax',
    summary:
      'Чиглэл бүр дээрх fare base-ийн үндсэн үнэ (Fare) ба хөөрөх нисэх буудлын татвар (Fare Tax).',
    steps: [
      'From (шаардлагатай бол To) сонгоод “Search” дарна (“Clear” — бүх чиглэл).',
      '“Add fare” — Fare base, чиглэл, үнэ, валют, хүчинтэй хугацааг (From / To date) оруулна.',
      '“Add fare tax” — From буудал дээр Tax code, зорчигчийн төрөл (ADT / CHD / INF), Trip (OW / RT), дүнг оруулна.',
      'Нэг fare-д өөр татвар хэрэгтэй бол fare-ийн мөр дээр дарж (эсвэл “Tax override”) “Add override” хийнэ.',
    ],
    sections: [
      {
        title: 'Татвар хэрхэн бодогдох вэ',
        items: [
          'OW татвар — хөөрөх буудлынх: UBN дээр нэмсэн OW татвар UBN-ээс эхэлсэн бүх OW fare-д ногдоно.',
          'RT татвар — хоёр талын буудлын RT татварыг нэмээд 70%-ийг авна: UBN ⇄ PQC = (UBN RT + PQC RT) × 70%.',
          'Override (fare дээр нэмсэн) татвар хөнгөлөлтгүй, оруулсан дүнгээрээ ногдоно.',
          'Fare-д нэмсэн override нь ижил Tax code-той буудлын татварыг зөвхөн тэр fare-д орлоно (fare-ийн OW / RT-г авна).',
          'Хүснэгтийн Tax (ADT) — насанд хүрэгчийн нийт татвар, Total = үнэ + татвар.',
          'Хүүхэд / нярайн хөнгөлөлт Booking Class - Fare Base хуудасны fare discount-аас ирнэ.',
        ],
      },
    ],
    notes: ['Tax code-ыг эхлээд “Tax Code” хуудсанд үүсгэнэ.'],
  },

  '/fare-settings/tax-codes': {
    title: 'Tax Code',
    summary:
      'Fare Tax-д ашиглагдах татварын кодууд (жишээ нь YQ — түлшний нэмэгдэл, MN — нисэх буудлын хураамж).',
    steps: [
      '“Create tax code” — Tax code (A-Z / 0-9, 10 тэмдэгт хүртэл), нэрийг оруулна.',
      'Ашиглахаа больсон кодыг устгахын оронд Active-ийг унтраана.',
    ],
  },

  '/fare-settings/modifications': {
    title: 'Modification',
    summary:
      'RBD бүрийн буцаалт, нэр / огноо / чиглэл солих, цуцлах, no-show-ийн торгууль ба зөвшөөрөл.',
    steps: [
      '“Create modification rule” — RBD, төрөл (Refund, Name change, Date change, Route change, Cancel, No-show)-ийг сонгоно.',
      'Timeframe — нислэгээс хэдэн цагийн өмнөх хугацаанд энэ дүрэм үйлчлэх (хүснэгтэд “< 24 h” гэж харагдана).',
      'Amount (тогтмол дүн) эсвэл Percentage (%) — ашиглахгүйг нь 0 үлдээнэ.',
      'Allowed — тухайн өөрчлөлтийг зөвшөөрөх эсэх (N бол хийх боломжгүй).',
    ],
  },

  '/inventory/fares': {
    title: 'Fare and pricing',
    summary:
      'Чиглэл, cabin, RBD (захиалгын анги) бүрийн үнэ, татвар, хүүхэд / нярайн хөнгөлөлт.',
    steps: [
      '“Create fare” — Origin, Destination, OW (нэг чиглэл) / RT (явах-буцах), Cabin, RBD оруулна.',
      'Fare — үндсэн үнэ, Tax — татвар.',
      'CHD discount % — хүүхдийн (2–11 нас) хөнгөлөлт. INF discount % — нярайн (2 хүртэл) хөнгөлөлт.',
      'Valid from / to — үнэ хүчинтэй хугацаа.',
    ],
    sections: [
      {
        title: 'Тооцоо',
        items: [
          'Хүүхэд: үнэ × (100 − CHD %) / 100, татвар бүтнээрээ.',
          'Нярай: үнэ × (100 − INF %) / 100, татваргүй.',
          'Нас нислэгийн өдрөөр тооцогдоно.',
        ],
      },
    ],
  },

  '/inventory/seat-allocations': {
    list: false,
    title: 'Seat allocations',
    summary:
      'Нислэг тус бүрийн cabin-ий суудал болон захиалгын ангиллын (RBD) nested хязгаар — ameliaRES-ийн “Seat Allocations” цонх.',
    steps: [
      'Огноо, нислэгийн дугаараар “Look up” хийж зүүн талын жагсаалтаас нислэгээ сонгоно.',
      '“No limits” гэсэн нислэгт “Create from aircraft cabins” (онгоцны cabin-ий суудал, бүх RBD бүтэн нээлттэй) эсвэл “From a template…” дарж inventory үүсгэнэ.',
      'Class of service хүснэгтэд cabin бүрийн Seats, Oversell (илүү зарах), Curtail (борлуулалтаас хасах)-ийг засаад “Save cabins”.',
      'Booking codes хүснэгтэд ангилал бүрийн Seats-ийг засаж, Closed-оор хаагаад “Save … classes”.',
      '“Roll forward” — энэ нислэгийн тохиргоог ижил дугаартай дараагийн нислэгүүд рүү хуулна. “Save as template” — загвар болгон хадгална.',
    ],
    sections: [
      {
        title: 'Тооцоо',
        items: [
          'Seats = тухайн ангилал болон түүний доорх (Parent-ээр холбогдсон) бүх ангилал нийлээд зарж болох дээд тоо.',
          'Avail = min(Seats − Below, эцэг ангиллын Avail). Below = тухайн болон доорх ангиллуудын нийт зарагдсан.',
          'Cabin-ий Avail = Seats + Oversell − Curtail − Sold − агентлагийн зарагдаагүй блок.',
          'Хямд ангилал дүүрэхэд зорчигч дараагийн үнэтэй ангилал руу шилжинэ.',
        ],
      },
    ],
    notes: [
      'Агентлагийн блокоор хийсэн захиалга ангиллын хязгаарт баригдахгүй, гэхдээ Sold-д тоологдоно.',
      'Ангилал эцгийнхээ Seats-ээс, root ангилал cabin-аас их байж болохгүй. Cabin-ийг багасгахад дээрх хязгаарууд автоматаар буурна.',
      'Fare class-д Waitlist (HL) асаалттай бол дүүрсэн ангиллын захиалга хүлээлгийн жагсаалтад орно.',
      '“Remove limits” — inventory-г устгаж, нислэгийг хязгааргүй горимд буцаана.',
    ],
  },
  '/inventory/seat-templates': {
    list: false,
    title: 'Seat allocation templates',
    summary:
      'Cabin-ий суудал, ангиллын хязгаарын хадгалсан загварууд. Seat allocations дээрээс нислэгүүдэд, эсвэл Flight series-ээр шинэ нислэгт автоматаар хэрэглэгдэнэ.',
    steps: [
      'Загвар үүсгэх: Seat allocations дээр нислэгээ тохируулаад “Save as template”.',
      'Энд загвараа сонгож cabin болон ангиллын Seats-ийг засаад “Save template”.',
      'Flight series-ийн “Seat template”-д сонговол тухайн series-ээс шинээр үүсэх нислэгүүдэд автоматаар тавигдана.',
    ],
    notes: ['Хоосон үлдээсэн ангилал загвар хэрэглэсэн нислэг дээр зарагдахгүй.'],
  },
  '/inventory/bookings': {
    title: 'Modification',
    summary:
      'Захиалгууд (PNR) — зорчигч, нислэг, тасалбар, агентлаг, төлбөрийн дүн.',
    steps: [
      'PNR, холбоо барих и-мэйл / утас эсвэл агентлагаар хайна. Status, Source-оор шүүнэ.',
      'Мөр дээр дарж дэлгэрэнгүйг нээнэ — зорчигчид, сегментүүд, тасалбарын дугаар.',
      '“Cancel booking” — захиалгын бүх зорчигчийг цуцална.',
    ],
    notes: [
      'Бүртгүүлсэн (checked-in) эсвэл ачаа тушаасан зорчигчийг цуцлахын өмнө бүртгэл ба ачааг нь болиулна.',
    ],
  },

  '/inventory/baggage-overrides': {
    title: 'Override baggage allowance',
    summary:
      'Зорчигчид урьдчилан төлсөн нэмэлт ачаа (XBAG) олгох. Бүртгэлийн ажилтан ачаа авахад энэ ширхгээр хязгаарлана.',
    steps: [
      '“Create allowance” — PNR, нислэг, зорчигч (ОВОГ/НЭР), ширхэг, нийт кг-ийг оруулна.',
    ],
  },

  '/inventory/carriage': {
    list: false,
    title: 'Conditions of carriage',
    summary: 'Тээврийн нөхцөл — e-ticket ба агентлагийн портал дээр харагдана.',
    steps: ['Агаарын компанийн текстийг засаж (Markdown) “Save” дарна.'],
  },

  '/reports/traffic': {
    title: 'Traffic & PAX summary',
    summary:
      'Үйлдэгдсэн нислэгүүд — нисэн зорчигч, online check-in, go-show / no-show, ачаа.',
    steps: [
      'Огнооны хүрээ сонгоно. Нислэг, чиглэл, онгоцоор хайна. “Export”-оор Excel татна.',
    ],
    notes: [
      'Go-show — бүртгэлийн ангилал дээр шууд нэмэгдсэн зорчигч. No-show — захиалсан ч ирээгүй.',
      'Зөвхөн gate хаагдсан эсвэл хөөрсөн нислэгүүд орно.',
    ],
  },

  '/reports/pnl': {
    list: false,
    title: 'PNL report',
    summary:
      'Зорчигчдын нэрсийн жагсаалт (PNL) — очих буудал руу илгээх SITA телекс.',
    steps: [
      'Нислэгээ сонгоно — PNL текст автоматаар үүснэ.',
      '“Copy” — текстийг хуулна. “Send” — станц руу и-мэйлээр илгээнэ.',
    ],
    notes: [
      'Цуцлагдсан болон waitlist-д байгаа зорчигч PNL-д орохгүй. Нярай том хүнийхээ доор бичигдэнэ.',
    ],
  },

  '/reports/fare-info': {
    title: 'Fare info',
    summary: 'Идэвхтэй үнүүд — чиглэл, RBD бүрээр том хүн, хүүхэд, нярайн үнэ.',
    steps: ['Чиглэл эсвэл RBD-ээр хайна, Cabin-аар шүүнэ.'],
  },

  '/reports/sales': {
    title: 'Sales report',
    summary: 'Борлуулсан тасалбар — зорчигч бүрийн үнэ, татвар, агентлагаар.',
    steps: [
      'Огнооны хүрээ сонгоно. PNR, нэр, чиглэл, агентлагаар хайна. “Export”-оор Excel татна.',
    ],
    notes: ['“Direct” — агентлаггүй, агаарын компани шууд борлуулсан.'],
  },

  '/reports/station': {
    title: 'Station report',
    summary:
      'Хөөрсөн нислэгүүд — off-block, takeoff, буух цаг, саатлын шалтгаан, зорчигч, ачаа.',
    steps: [
      'Огнооны хүрээ сонгоно. Нислэг, чиглэл, саатлын шалтгаанаар хайна.',
    ],
    notes: ['Цагууд Flight manager-ийн “Close flight and time” хэсгээс ирнэ.'],
  },

  '/reports/pax-search': {
    title: 'PAX search',
    summary:
      'Бүх нислэгээс зорчигч хайх — нэр, PNR, паспорт, утас, тасалбарын дугаараар.',
    steps: [
      'Хамгийн багадаа 2 тэмдэгт оруулна. Илэрцэд нислэг, суудал, төлөв, агентлаг харагдана.',
    ],
  },

  '/requests/charter': {
    title: 'Requests from agencies',
    summary: 'Агентлагуудаас ирсэн чартер нислэгийн хүсэлт.',
    steps: [
      'Хүсэлтийг шалгана — чиглэл, огноо, зорчигчийн тоо.',
      'Мөрийн товчоор төлвийг өөрчилнө: Pending (хянаж байна) → Approved (зөвшөөрсөн) эсвэл Rejected (татгалзсан).',
    ],
  },

  '/access/users': {
    title: 'Users',
    summary:
      'Системийн хэрэглэгчид — back office, станцын ажилтан, gate agent, агентлагийн ажилтан.',
    steps: [
      '“Create user” — нэр, и-мэйл, утас, эрх (Role), нууц үг.',
      'Агаарын компанийн ажилтанд Airline, станцын / gate-ийн ажилтанд Station (нисэх буудал), агентлагийн ажилтанд Agency-г заавал сонгоно.',
      '“Active”-ийг арилгавал хэрэглэгч нэвтэрч чадахгүй.',
    ],
    notes: [
      'Станцын ажилтан зөвхөн өөрийн буудлаас хөөрөх нислэгүүдийг харна.',
      'Gate agent-ыг нислэгт Flight manager-ээс оноодог.',
    ],
  },

  '/access/roles': {
    title: 'Roles & permission',
    summary: 'Эрхийн бүлгүүд ба тэдгээрийн зөвшөөрлүүд.',
    steps: [
      'Role үүсгэж нэр, slug, хамрах хүрээ (Scope) сонгоно: system, airline, airport, agency.',
      'Бүлэг тус бүрээс зөвшөөрлүүдийг чагтална. Бүлгийн гарчгийн сонголт бүлгийг бүхэлд нь асаана.',
    ],
    notes: [
      'Цэсний хуудас зөвшөөрлөөр харагдана — зөвшөөрөлгүй хуудас цэсэнд гарахгүй.',
    ],
  },

  '/system/notifications': {
    title: 'Notifications',
    summary: 'Агентлагуудад нэвтрэх үед харагдах мэдэгдэл.',
    steps: [
      'Гарчиг, мессеж оруулна. Agency хоосон бол бүх агентлагт харагдана.',
      '“Must acknowledge” — агентлаг уншсанаа заавал баталгаажуулна.',
    ],
  },

  '/system/terms': {
    title: 'Terms & conditions',
    summary:
      'Ачааны бодлогын текстүүд — захиалга, e-ticket, online check-in дээр харагдана.',
    steps: [
      'Гарчиг, төрөл (Cabin baggage / Checked baggage), хэл (Монгол / English), текстээ оруулна.',
      'Хэл бүрт тусад нь текст үүсгэнэ.',
    ],
  },

  '/system/issue-reports': {
    title: 'Issue reports',
    summary:
      'Хэрэглэгчид хуудас бүрийн “?” туслах цонхноос илгээсэн асуудлууд — зөвхөн System administrator харна.',
    steps: [
      'Status-аар шүүнэ (Open, In progress, Resolved, Rejected), огнооны хүрээ, хайлтаар (мессеж, хуудас, хэрэглэгч) хайна.',
      'Мөр дээр дарж бүтэн мессежийг харна, Status-ыг сольж юу хийснээ Note-д бичнэ.',
    ],
    notes: ['Resolved / Rejected болгоход хэн, хэзээ хаасан нь автоматаар хадгалагдана; дахин нээхэд арилна.'],
  },
}

export function helpForPath(
  pathname: string,
  isAgency = false
): PageHelp | undefined {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return PAGE_HELP[
    isAgency && path === '/access/users' ? '/agency/users' : path
  ]
}
