export interface BdLocationEntry {
  division: string;
  district: string;
  upazilaThana: string;
  postOffice: string;
  postCode: string;
  unionWard: string;
}

export const BD_DIVISIONS: string[] = [
  'Dhaka',
  'Chattogram',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Sylhet',
  'Rangpur',
  'Mymensingh',
];

/**
 * Complete 64 Districts of Bangladesh mapped to their Division,
 * representative Upazilas/Thanas, Post Offices (with postal codes), and Unions/Wards
 * for instant offline auto-search in Employee Address & Location entry.
 */
export const BD_DISTRICT_MAP: Record<
  string,
  Array<{
    district: string;
    upazilas: Array<{
      name: string;
      postOffice: string;
      postCode: string;
      unions: string[];
    }>;
  }>
> = {
  Dhaka: [
    {
      district: 'Dhaka',
      upazilas: [
        { name: 'Mirpur Model Thana', postOffice: 'Mirpur TSO', postCode: '1216', unions: ['Mirpur DOHS', 'Pallabi Ward-02', 'Kazipara', 'Shewrapara'] },
        { name: 'Gulshan Thana', postOffice: 'Gulshan', postCode: '1212', unions: ['Gulshan-1', 'Gulshan-2', 'Banani', 'Baridhara'] },
        { name: 'Dhanmondi Thana', postOffice: 'Jigatala TSO', postCode: '1209', unions: ['Dhanmondi Ward-15', 'Kalabagan', 'Sukrabad'] },
        { name: 'Uttara West Thana', postOffice: 'Uttara Model Town', postCode: '1230', unions: ['Sector-03', 'Sector-07', 'Sector-11', 'Sector-13'] },
        { name: 'Savar Upazila', postOffice: 'Savar', postCode: '1340', unions: ['Ashulia', 'Birulia', 'Dhamsona', 'Savar Pourashava', 'Yearpur'] },
        { name: 'Keraniganj Upazila', postOffice: 'Keraniganj', postCode: '1310', unions: ['Aganagar', 'Jinjira', 'Kalindi', 'Shubhadya'] },
        { name: 'Dhamrai Upazila', postOffice: 'Dhamrai', postCode: '1350', unions: ['Amta', 'Baisakanda', 'Dhamrai Sadar', 'Kulla'] },
        { name: 'Dohar Upazila', postOffice: 'Joypara', postCode: '1331', unions: ['Bilashpur', 'Kushumhati', 'Mahmudpur', 'Nayabari'] },
        { name: 'Nawabganj Upazila', postOffice: 'Nawabganj', postCode: '1320', unions: ['Agla', 'Bakshnagar', 'Bandura', 'Kalakopa'] },
      ],
    },
    {
      district: 'Gazipur',
      upazilas: [
        { name: 'Gazipur Sadar', postOffice: 'Gazipur Sadar', postCode: '1700', unions: ['Tongi', 'Konabari', 'Kashimpur', 'Bason', 'Mirzapur'] },
        { name: 'Kaliakair', postOffice: 'Kaliakair', postCode: '1750', unions: ['Mouchak', 'Chandra', 'Boali', 'Sreefaltali'] },
        { name: 'Sreepur', postOffice: 'Sreepur', postCode: '1740', unions: ['Maona', 'Barmi', 'Gazipur Union', 'Telihati'] },
        { name: 'Kaliganj', postOffice: 'Kaliganj', postCode: '1720', unions: ['Bahadurshadi', 'Baktarpur', 'Tumulia'] },
        { name: 'Kapasia', postOffice: 'Kapasia', postCode: '1730', unions: ['Barishabo', 'Chandpur', 'Kapasia Sadar'] },
      ],
    },
    {
      district: 'Narayanganj',
      upazilas: [
        { name: 'Narayanganj Sadar', postOffice: 'Narayanganj Sadar', postCode: '1400', unions: ['Fatullah', 'Siddhirganj', 'Kashipur', 'Enayetnagar'] },
        { name: 'Rupganj', postOffice: 'Murapara', postCode: '1464', unions: ['Bhulta', 'Golakandail', 'Tarabo', 'Kanchan'] },
        { name: 'Sonargaon', postOffice: 'Mograpara', postCode: '1441', unions: ['Kanchpur', 'Mograpara', 'Pirojpur', 'Vaidyerbazar'] },
        { name: 'Bandar', postOffice: 'Bandar', postCode: '1410', unions: ['Dhamgar', 'Kalagachia', 'Madanpur'] },
        { name: 'Araihazar', postOffice: 'Araihazar', postCode: '1450', unions: ['Bishnandi', 'Duptara', 'Gopaldi'] },
      ],
    },
    { district: 'Narsingdi', upazilas: [{ name: 'Narsingdi Sadar', postOffice: 'Narsingdi Sadar', postCode: '1600', unions: ['Madhabdi', 'Chinispur', 'Shilmandi', 'Panchdona'] }, { name: 'Palash', postOffice: 'Ghorashal', postCode: '1613', unions: ['Charsindur', 'Danga', 'Jinardi'] }] },
    { district: 'Manikganj', upazilas: [{ name: 'Manikganj Sadar', postOffice: 'Manikganj Sadar', postCode: '1800', unions: ['Atigram', 'Betila Mitara', 'Garpara', 'Jagir'] }, { name: 'Saturia', postOffice: 'Saturia', postCode: '1810', unions: ['Baliati', 'Daragram', 'Fukurhati'] }] },
    { district: 'Munshiganj', upazilas: [{ name: 'Munshiganj Sadar', postOffice: 'Munshiganj Sadar', postCode: '1500', unions: ['Adhara', 'Bajrajogini', 'Panchasar', 'Rikabibazar'] }, { name: 'Sreenagar', postOffice: 'Sreenagar', postCode: '1550', unions: ['Bhagyakul', 'Hasara', 'Sholaghar'] }] },
    { district: 'Tangail', upazilas: [{ name: 'Tangail Sadar', postOffice: 'Tangail Sadar', postCode: '1900', unions: ['Baghil', 'Gala', 'Gharinda', 'Porabari'] }, { name: 'Mirzapur', postOffice: 'Mirzapur', postCode: '1940', unions: ['Ajgana', 'Bahuria', 'Gorai'] }] },
    { district: 'Kishoreganj', upazilas: [{ name: 'Kishoreganj Sadar', postOffice: 'Kishoreganj Sadar', postCode: '2300', unions: ['Binnati', 'Chauddasata', 'Josodal', 'Maria'] }, { name: 'Bhairab', postOffice: 'Bhairab', postCode: '2350', unions: ['Aganagar', 'Kalikaprasad', 'Shimulkandi'] }] },
    { district: 'Faridpur', upazilas: [{ name: 'Faridpur Sadar', postOffice: 'Faridpur Sadar', postCode: '7800', unions: ['Aliabad', 'Ambikapur', 'Kanaipur', 'Krishnanagar'] }] },
    { district: 'Gopalganj', upazilas: [{ name: 'Gopalganj Sadar', postOffice: 'Gopalganj Sadar', postCode: '8100', unions: ['Boultali', 'Gopinathpur', 'Ulpur'] }, { name: 'Tungipara', postOffice: 'Tungipara', postCode: '8120', unions: ['Barni', 'Dumuria', 'Patgati'] }] },
    { district: 'Madaripur', upazilas: [{ name: 'Madaripur Sadar', postOffice: 'Madaripur Sadar', postCode: '7900', unions: ['Bahadurpur', 'Dudhkhal', 'Mostafapur'] }] },
    { district: 'Rajbari', upazilas: [{ name: 'Rajbari Sadar', postOffice: 'Rajbari Sadar', postCode: '7700', unions: ['Alipur', 'Banibaha', 'Basantapur'] }] },
    { district: 'Shariatpur', upazilas: [{ name: 'Shariatpur Sadar', postOffice: 'Shariatpur Sadar', postCode: '8000', unions: ['Angaria', 'Chikandi', 'Palong'] }] },
  ],
  Chattogram: [
    {
      district: 'Chattogram',
      upazilas: [
        { name: 'Agrabad / Double Mooring Thana', postOffice: 'Agrabad GPO', postCode: '4100', unions: ['Agrabad C/A', 'Halishahar', 'Pathantooly'] },
        { name: 'EPZ / Bandar Thana', postOffice: 'CEPZ', postCode: '4223', unions: ['South Halishahar', 'Bandar Tila', 'Saltgola'] },
        { name: 'Panchlaish Thana', postOffice: 'Chawkbazar', postCode: '4203', unions: ['Nasirabad', 'Muradpur', 'Sholashahar'] },
        { name: 'Sitakunda Upazila', postOffice: 'Sitakunda', postCode: '4310', unions: ['Bhatiary', 'Fouzdarhat', 'Kumira', 'Barabkunda'] },
        { name: 'Patiya Upazila', postOffice: 'Patiya', postCode: '4370', unions: ['Bara Uthan', 'Dhalghat', 'Kachuai'] },
      ],
    },
    { district: "Cox's Bazar", upazilas: [{ name: "Cox's Bazar Sadar", postOffice: "Cox's Bazar Sadar", postCode: '4700', unions: ['Jhilwanja', 'Khurushkul', 'PM Khali'] }, { name: 'Teknaf', postOffice: 'Teknaf', postCode: '4760', unions: ['Baharchhara', 'Nhilla', 'Sabrang'] }] },
    { district: 'Cumilla', upazilas: [{ name: 'Cumilla Adarsha Sadar', postOffice: 'Cumilla Sadar', postCode: '3500', unions: ['Amratali', 'Durgapur', 'Jagannathpur', 'Kalir Bazar'] }, { name: 'Daudkandi', postOffice: 'Daudkandi', postCode: '3516', unions: ['Eliotganj', 'Gouripur', 'Padua'] }] },
    { district: 'Brahmanbaria', upazilas: [{ name: 'Brahmanbaria Sadar', postOffice: 'Brahmanbaria Sadar', postCode: '3400', unions: ['Basudeb', 'Machhihata', 'Natai', 'Suhilpur'] }] },
    { district: 'Chandpur', upazilas: [{ name: 'Chandpur Sadar', postOffice: 'Chandpur Sadar', postCode: '3600', unions: ['Ashikati', 'Bagadi', 'Kalyanpur', 'Shah Mahmudpur'] }] },
    { district: 'Feni', upazilas: [{ name: 'Feni Sadar', postOffice: 'Feni Sadar', postCode: '3900', unions: ['Baligaon', 'Dharmapur', 'Fazilpur', 'Kalidah'] }] },
    { district: 'Lakshmipur', upazilas: [{ name: 'Lakshmipur Sadar', postOffice: 'Lakshmipur Sadar', postCode: '3700', unions: ['Bhabaniganj', 'Chandraganj', 'Dalal Bazar'] }] },
    { district: 'Noakhali', upazilas: [{ name: 'Noakhali Sadar', postOffice: 'Maijdee Court', postCode: '3800', unions: ['Binodpur', 'Dadpur', 'Kadir Hanif', 'Noannai'] }] },
    { district: 'Bandarban', upazilas: [{ name: 'Bandarban Sadar', postOffice: 'Bandarban Sadar', postCode: '4600', unions: ['Bandarban Sadar', 'Kuhalong', 'Rajbila'] }] },
    { district: 'Khagrachhari', upazilas: [{ name: 'Khagrachhari Sadar', postOffice: 'Khagrachhari Sadar', postCode: '4400', unions: ['Bhaibonchhara', 'Golabari', 'Perachhara'] }] },
    { district: 'Rangamati', upazilas: [{ name: 'Rangamati Sadar', postOffice: 'Rangamati Sadar', postCode: '4500', unions: ['Balukhali', 'Bandukbhanga', 'Jibtali'] }] },
  ],
  Khulna: [
    {
      district: 'Meherpur',
      upazilas: [
        { name: 'Meherpur Sadar', postOffice: 'Meherpur Sadar', postCode: '7100', unions: ['Amjhupi', 'Buripota', 'Kutubpur', 'Pirojpur', 'Amdah'] },
        { name: 'Gangni', postOffice: 'Gangni', postCode: '7110', unions: ['Bamundi', 'Dhankhola', 'Kazipur', 'Matmura', 'Saharbati'] },
        { name: 'Mujibnagar', postOffice: 'Mujibnagar', postCode: '7102', unions: ['Bagoan', 'Dariapur', 'Mahajanpur', 'Monaikhali'] },
      ],
    },
    { district: 'Khulna', upazilas: [{ name: 'Khulna Sadar', postOffice: 'Khulna GPO', postCode: '9000', unions: ['Sonadanga', 'Khalishpur', 'Daulatpur', 'Boyra'] }, { name: 'Dumuria', postOffice: 'Dumuria', postCode: '9250', unions: ['Atlia', 'Gutin', 'Raghunathpur'] }] },
    { district: 'Jashore', upazilas: [{ name: 'Jashore Sadar', postOffice: 'Jashore Sadar', postCode: '7400', unions: ['Arabpur', 'Chanchra', 'Noapara', 'Upashahar'] }, { name: 'Sharsha', postOffice: 'Benapole', postCode: '7431', unions: ['Benapole', 'Bagachra', 'Navaron'] }] },
    { district: 'Kushtia', upazilas: [{ name: 'Kushtia Sadar', postOffice: 'Kushtia Sadar', postCode: '7000', unions: ['Alampur', 'Battail', 'Harinarayanpur', 'Mazampur'] }, { name: 'Kumarkhali', postOffice: 'Kumarkhali', postCode: '7010', unions: ['Bagulat', 'Chapra', 'Shilaidah'] }] },
    { district: 'Chuadanga', upazilas: [{ name: 'Chuadanga Sadar', postOffice: 'Chuadanga Sadar', postCode: '7200', unions: ['Alukdia', 'Begumpur', 'Mominpur', 'Shankarchandra'] }] },
    { district: 'Jhenaidah', upazilas: [{ name: 'Jhenaidah Sadar', postOffice: 'Jhenaidah Sadar', postCode: '7300', unions: ['Dogachhi', 'Fursandi', 'Harishankarpur', 'Paglakanai'] }] },
    { district: 'Magura', upazilas: [{ name: 'Magura Sadar', postOffice: 'Magura Sadar', postCode: '7600', unions: ['Atharakhada', 'Bagia', 'Hazipur', 'Jagdal'] }] },
    { district: 'Narail', upazilas: [{ name: 'Narail Sadar', postOffice: 'Narail Sadar', postCode: '7500', unions: ['Auria', 'Bansgram', 'Chakla', 'Maizpara'] }] },
    { district: 'Bagerhat', upazilas: [{ name: 'Bagerhat Sadar', postOffice: 'Bagerhat Sadar', postCode: '9300', unions: ['Barui Para', 'Bishnupur', 'Dema', 'Karapara'] }, { name: 'Mongla', postOffice: 'Mongla Port', postCode: '9351', unions: ['Burirdanga', 'Chandpai', 'Chila'] }] },
    { district: 'Satkhira', upazilas: [{ name: 'Satkhira Sadar', postOffice: 'Satkhira Sadar', postCode: '9400', unions: ['Agardari', 'Alipur', 'Bhomra', 'Labsha'] }] },
  ],
  Rajshahi: [
    { district: 'Rajshahi', upazilas: [{ name: 'Boalia Thana', postOffice: 'Rajshahi GPO', postCode: '6000', unions: ['Shaheb Bazar', 'Uposhohor', 'Kazla'] }, { name: 'Paba', postOffice: 'Nowhata', postCode: '6213', unions: ['Damkura', 'Harian', 'Hujuripara'] }] },
    { district: 'Bogura', upazilas: [{ name: 'Bogura Sadar', postOffice: 'Bogura Sadar', postCode: '5800', unions: ['Erulia', 'Fapor', 'Gokul', 'Nishindara'] }, { name: 'Sherpur', postOffice: 'Sherpur', postCode: '5840', unions: ['Bhabanipur', 'Garidaha', 'Mirzapur'] }] },
    { district: 'Pabna', upazilas: [{ name: 'Pabna Sadar', postOffice: 'Pabna Sadar', postCode: '6600', unions: ['Ataikula', 'Dapunia', 'Hemayetpur', 'Maligacha'] }, { name: 'Ishwardi', postOffice: 'Ishwardi', postCode: '6620', unions: ['Dashuria', 'Pakshi', 'Sara'] }] },
    { district: 'Sirajganj', upazilas: [{ name: 'Sirajganj Sadar', postOffice: 'Sirajganj Sadar', postCode: '6700', unions: ['Bagbati', 'Bahuli', 'Kalia Haripur', 'Sialkol'] }] },
    { district: 'Natore', upazilas: [{ name: 'Natore Sadar', postOffice: 'Natore Sadar', postCode: '6400', unions: ['Bara Harishpur', 'Chhatni', 'Dighapatia', 'Tebaria'] }] },
    { district: 'Naogaon', upazilas: [{ name: 'Naogaon Sadar', postOffice: 'Naogaon Sadar', postCode: '6500', unions: ['Balihar', 'Boalia', 'Hapania', 'Kirtipur'] }] },
    { district: 'Chapainawabganj', upazilas: [{ name: 'Chapainawabganj Sadar', postOffice: 'Chapainawabganj', postCode: '6300', unions: ['Alatuli', 'Baliadanga', 'Gobratala', 'Ranihati'] }] },
    { district: 'Joypurhat', upazilas: [{ name: 'Joypurhat Sadar', postOffice: 'Joypurhat Sadar', postCode: '5900', unions: ['Amdai', 'Bambu', 'Dhalahar', 'Mohammadabad'] }] },
  ],
  Barishal: [
    { district: 'Barishal', upazilas: [{ name: 'Barishal Sadar', postOffice: 'Barishal GPO', postCode: '8200', unions: ['Chandpura', 'Charmonai', 'Kashipur', 'Raipasha Karapur'] }] },
    { district: 'Bhola', upazilas: [{ name: 'Bhola Sadar', postOffice: 'Bhola Sadar', postCode: '8300', unions: ['Alinagar', 'Bapta', 'Dhania', 'Ilisha'] }] },
    { district: 'Patuakhali', upazilas: [{ name: 'Patuakhali Sadar', postOffice: 'Patuakhali Sadar', postCode: '8600', unions: ['Auliapur', 'Badarpur', 'Jainkati', 'Laukati'] }] },
    { district: 'Pirojpur', upazilas: [{ name: 'Pirojpur Sadar', postOffice: 'Pirojpur Sadar', postCode: '8500', unions: ['Durgapur', 'Kadamtala', 'Kalakhali', 'Shikarpur'] }] },
    { district: 'Barguna', upazilas: [{ name: 'Barguna Sadar', postOffice: 'Barguna Sadar', postCode: '8700', unions: ['Ayila Patakata', 'Badarkhali', 'Gaurichanna'] }] },
    { district: 'Jhalokathi', upazilas: [{ name: 'Jhalokathi Sadar', postOffice: 'Jhalokathi Sadar', postCode: '8400', unions: ['Basanda', 'Binaykati', 'Gabkha Dhansiri', 'Kirtipasha'] }] },
  ],
  Sylhet: [
    { district: 'Sylhet', upazilas: [{ name: 'Sylhet Sadar', postOffice: 'Sylhet GPO', postCode: '3100', unions: ['Zindabazar', 'Amberkhana', 'Khadimnagar', 'Tukerbazar'] }, { name: 'Beanibazar', postOffice: 'Beanibazar', postCode: '3170', unions: ['Alinagar', 'Charkhai', 'Sheola'] }] },
    { district: 'Moulvibazar', upazilas: [{ name: 'Moulvibazar Sadar', postOffice: 'Moulvibazar Sadar', postCode: '3200', unions: ['Akhailkura', 'Chandnighat', 'Kamalpur', 'Mostafapur'] }, { name: 'Sreemangal', postOffice: 'Sreemangal', postCode: '3210', unions: ['Ashidron', 'Bhunabir', 'Kalighat'] }] },
    { district: 'Habiganj', upazilas: [{ name: 'Habiganj Sadar', postOffice: 'Habiganj Sadar', postCode: '3300', unions: ['Gopaya', 'Laskarput', 'Nizampur', 'Richi'] }] },
    { district: 'Sunamganj', upazilas: [{ name: 'Sunamganj Sadar', postOffice: 'Sunamganj Sadar', postCode: '3000', unions: ['Gourarang', 'Jahangirnagar', 'Mollapara', 'Surma'] }] },
  ],
  Rangpur: [
    { district: 'Rangpur', upazilas: [{ name: 'Rangpur Sadar', postOffice: 'Rangpur GPO', postCode: '5400', unions: ['Chandanpat', 'Haridebpur', 'Mominpur', 'Sadyapushkarini'] }] },
    { district: 'Dinajpur', upazilas: [{ name: 'Dinajpur Sadar', postOffice: 'Dinajpur Sadar', postCode: '5200', unions: ['Auliapur', 'Chehelgazi', 'Fazilpur', 'Sankarpur'] }] },
    { district: 'Gaibandha', upazilas: [{ name: 'Gaibandha Sadar', postOffice: 'Gaibandha Sadar', postCode: '5700', unions: ['Badiakhali', 'Boali', 'Ghagoa', 'Kholahati'] }] },
    { district: 'Kurigram', upazilas: [{ name: 'Kurigram Sadar', postOffice: 'Kurigram Sadar', postCode: '5600', unions: ['Belgachha', 'Bhogdanga', 'Holokhana', 'Jatrapur'] }] },
    { district: 'Lalmonirhat', upazilas: [{ name: 'Lalmonirhat Sadar', postOffice: 'Lalmonirhat Sadar', postCode: '5500', unions: ['Barabari', 'Gokunda', 'Harati', 'Mahendranagar'] }] },
    { district: 'Nilphamari', upazilas: [{ name: 'Nilphamari Sadar', postOffice: 'Nilphamari Sadar', postCode: '5300', unions: ['Charaikhola', 'Gorgram', 'Itakhola', 'Tupamari'] }, { name: 'Saidpur', postOffice: 'Saidpur', postCode: '5310', unions: ['Bangalipur', 'Botlagari', 'Kamarpukur'] }] },
    { district: 'Panchagarh', upazilas: [{ name: 'Panchagarh Sadar', postOffice: 'Panchagarh Sadar', postCode: '5000', unions: ['Amarkhana', 'Chaklahat', 'Dhakkamara', 'Hafizabad'] }] },
    { district: 'Thakurgaon', upazilas: [{ name: 'Thakurgaon Sadar', postOffice: 'Thakurgaon Sadar', postCode: '5100', unions: ['Akcha', 'Begunbari', 'Gareya', 'Ruhia'] }] },
  ],
  Mymensingh: [
    { district: 'Mymensingh', upazilas: [{ name: 'Mymensingh Sadar', postOffice: 'Mymensingh GPO', postCode: '2200', unions: ['Akua', 'Bhabkhali', 'Char Ishwardia', 'Shambhuganj'] }, { name: 'Bhaluka', postOffice: 'Bhaluka', postCode: '2240', unions: ['Bharadoba', 'Habirbari', 'Mallikbari'] }] },
    { district: 'Jamalpur', upazilas: [{ name: 'Jamalpur Sadar', postOffice: 'Jamalpur Sadar', postCode: '2000', unions: ['Banschara', 'Kendua', 'Nandina', 'Sharifpur'] }] },
    { district: 'Netrokona', upazilas: [{ name: 'Netrokona Sadar', postOffice: 'Netrokona Sadar', postCode: '2400', unions: ['Amtala', 'Challissha', 'Kailati', 'Thakurakona'] }] },
    { district: 'Sherpur', upazilas: [{ name: 'Sherpur Sadar', postOffice: 'Sherpur Sadar', postCode: '2100', unions: ['Bajitkhila', 'Char Mochharia', 'Gajirkhamar', 'Kamaria'] }] },
  ],
};

// Flatten into searchable index for instant auto-search across all 64 districts
export const BD_LOCATION_INDEX: BdLocationEntry[] = (() => {
  const list: BdLocationEntry[] = [];
  for (const [division, districts] of Object.entries(BD_DISTRICT_MAP)) {
    for (const d of districts) {
      for (const u of d.upazilas) {
        for (const unionWard of u.unions) {
          list.push({
            division,
            district: d.district,
            upazilaThana: u.name,
            postOffice: u.postOffice,
            postCode: u.postCode,
            unionWard,
          });
        }
      }
    }
  }
  return list;
})();

export function searchBdLocations(query: string, limit = 12): BdLocationEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const results: BdLocationEntry[] = [];
  for (const item of BD_LOCATION_INDEX) {
    const haystack = `${item.division} ${item.district} ${item.upazilaThana} ${item.postOffice} ${item.postCode} ${item.unionWard}`.toLowerCase();
    if (tokens.every((t) => haystack.includes(t))) {
      results.push(item);
      if (results.length >= limit) break;
    }
  }
  return results;
}
