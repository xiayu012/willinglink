// 停水、污水、消防、建筑安全该向哪个部门举报（2026-12-23）。按全州名存，56 个辖区一个不少（report-hazard.test.mjs 会查）。
// 只有部门、电话、网址、邮箱和部门自己写明的答复时间，都是 2026-12-23 从部门自己的网页（或它的公开文件）上读到的；没读到的就不写，不猜。
// 没读到举报电话的：新泽西、萨摩亚、南卡、阿肯色的饮用水、康州的污水，只给部门页面。
// 水和污水归州：饮用水归哪个部门、污水归哪个部门，很多州不是同一家。消防和建筑归城市或县，州消防局是上一级。
// 哥伦比亚特区和怀俄明的饮用水由联邦环保局直接管，所以那两处的饮用水写的是联邦环保局。
// 「公开记录申请」要用这份名单时直接引入 hazardOffice()。

/**
 * @typedef {{ name: string, url: string, form?: boolean, email?: string, tel?: string, urgent?: string, days?: number, anon?: boolean, tip?: string }} Office
 * form：url 就是网上举报的入口；urgent：部门写明的紧急电话；days：部门自己写明多久内回话（日历日）；anon：部门写明可以不留名。
 */

/** 水和污水同一家的，写 both。 @type {Record<string, { both?: Office, water?: Office, sewage?: Office }>} */
const STATE_OFFICES = {
  Alabama: { both: { name: 'Alabama Department of Environmental Management', url: 'https://prd.adem.alabama.gov/complaints/submission.aspx', form: true } },
  Alaska: {
    water: { name: 'Alaska DEC Drinking Water Program', url: 'https://dec.alaska.gov/', tel: '907-269-7656', tip: 'Outside Anchorage call 1-866-956-7656.' },
    sewage: { name: 'Alaska DEC Division of Water', url: 'https://dec.alaska.gov/Applications/Water/Feedback/WastewaterComplaint/SubmitWastewaterComplaint', form: true },
  },
  Arizona: {
    water: { name: 'Arizona Department of Environmental Quality, Drinking Water', url: 'https://azdeq.gov/EnvironmentalComplaints', form: true, tel: '602-771-4648' },
    sewage: { name: 'Arizona Department of Environmental Quality, Wastewater', url: 'https://azdeq.gov/EnvironmentalComplaints', form: true, tel: '602-771-4571' },
  },
  Arkansas: {
    water: { name: 'Arkansas Department of Health, Engineering Section', url: 'https://healthy.arkansas.gov/programs-services/topics/drinking-water-plan-review' },
    sewage: { name: 'Arkansas Division of Environmental Quality', url: 'https://www.adeq.state.ar.us/complaints/', form: true },
  },
  California: {
    water: { name: 'State Water Resources Control Board, Division of Drinking Water', url: 'https://calepa.ca.gov/enforcement/complaints', form: true, email: 'complaints@calepa.ca.gov', tel: '916-449-5577', anon: true, tip: 'The CalEPA form and address send the complaint to the board that handles it.' },
    sewage: { name: 'California Environmental Protection Agency', url: 'https://calepa.ca.gov/enforcement/complaints', form: true, email: 'complaints@calepa.ca.gov', anon: true, tip: 'CalEPA sends the complaint to the water board that handles it.' },
  },
  Colorado: { both: { name: 'Colorado Department of Public Health and Environment', url: 'https://cdphe.colorado.gov/report-a-public-health-or-environmental-concern', form: true, urgent: '1-877-518-5608' } },
  Connecticut: {
    water: { name: 'Connecticut Department of Public Health, Drinking Water Section', url: 'https://portal.ct.gov/dph/drinking-water/dws/contact-information', email: 'DWDCompliance@ct.gov', tel: '860-509-7333', urgent: '860-509-8000' },
    sewage: { name: 'Connecticut Department of Energy and Environmental Protection', url: 'https://portal.ct.gov/deep' },
  },
  Delaware: {
    water: { name: 'Delaware Office of Drinking Water', url: 'https://dhss.delaware.gov/dph/', tel: '302-741-8630', urgent: '1-888-295-5156' },
    sewage: { name: 'Delaware DNREC Division of Water', url: 'https://dnrec.delaware.gov/water/', email: 'DOW_Concerns@delaware.gov', tel: '877-333-5987', urgent: '800-662-8802' },
  },
  'District of Columbia': {
    water: { name: 'U.S. Environmental Protection Agency, Region 3', url: 'https://echo.epa.gov/report-environmental-violations', form: true, tip: 'EPA itself enforces drinking water law in the District.' },
    sewage: { name: 'DC Department of Energy and Environment', url: 'https://doee.dc.gov/node/1520241', tel: '202-535-2600', tip: 'You can also report it through 311.' },
  },
  Florida: { both: { name: 'Florida Department of Environmental Protection', url: 'https://floridadep.gov/', email: 'Public.Services@FloridaDEP.gov', tel: '850-245-2118', tip: 'Some counties run the drinking water program themselves. Ask to be sent to the right district or county office.' } },
  Georgia: { both: { name: 'Georgia Environmental Protection Division', url: 'https://epd.georgia.gov/about-us/epd-district-offices', tel: '404-463-1511', urgent: '800-241-4113', tip: 'The district office for your county takes the complaint. Atlanta: 404-362-2671. Cartersville: 770-387-4900. Athens: 706-369-6376. Augusta: 706-667-4343. Macon: 478-751-6612. Albany: 229-430-4144. Brunswick: 912-264-7284.' } },
  Hawaii: {
    water: { name: 'Hawaii Department of Health, Safe Drinking Water Branch', url: 'https://health.hawaii.gov/sdwb', tel: '808-586-4258' },
    sewage: { name: 'Hawaii Department of Health, Wastewater Branch', url: 'https://health.hawaii.gov/wastewater/', tel: '808-586-4294' },
  },
  Idaho: { both: { name: 'Idaho Department of Environmental Quality', url: 'https://www.deq.idaho.gov/report-an-environmental-concern/', form: true, tel: '208-373-0502' } },
  Illinois: { both: { name: 'Illinois Environmental Protection Agency', url: 'https://epa.illinois.gov/pollution-complaint/submit-a-complaint.html', form: true, tel: '217-782-3397', urgent: '1-800-782-7860' } },
  Indiana: { both: { name: 'Indiana Department of Environmental Management', url: 'https://apps.idem.in.gov/complaintform/default.aspx', form: true, email: 'info@idem.in.gov', tel: '800-451-6027', days: 30, tip: 'Press option 3 when you call.' } },
  Iowa: { both: { name: 'Iowa Department of Natural Resources', url: 'https://iowadnr.gov/About-DNR/DNR-Staff-Offices/Environmental-Field-Offices', urgent: '515-204-3352', anon: true, tip: 'The field office for your county takes the complaint.' } },
  Kansas: { both: { name: 'Kansas Department of Health and Environment', url: 'https://www.kdhe.ks.gov/444/Environmental-Spill-Release-Reporting-Nu', urgent: '785-296-1679', tip: 'The KDHE district office takes sewage and water supply reports. The number is for after hours.' } },
  Kentucky: { both: { name: 'Kentucky Division of Water', url: 'https://dep.gateway.ky.gov/eForms/Anonymous/AnonymousForms.aspx?FormId=233', form: true, tel: '502-564-3410', urgent: '800-928-2380', anon: true } },
  Louisiana: {
    water: { name: 'Louisiana Department of Health, Safe Drinking Water Program', url: 'https://ldh.la.gov/form/84', form: true },
    sewage: { name: 'Louisiana Department of Environmental Quality', url: 'https://internet.deq.louisiana.gov/portal/ONLINESERVICES/FORMS/FILE-A-CITIZEN-COMPLAINT', form: true },
  },
  Maine: {
    water: { name: 'Maine Drinking Water Program', url: 'https://www.maine.gov/dhhs/mecdc/environmental-health/dwp/', tel: '207-287-2070', urgent: '207-557-4214' },
    sewage: { name: 'Maine Department of Environmental Protection', url: 'https://www.maine.gov/dep/contact/', tel: '207-287-7688', tip: 'That is the central office. Bangor area: 207-941-4570. Portland area: 207-822-6300. Northern Maine: 207-764-0477.' },
  },
  Maryland: { both: { name: 'Maryland Department of the Environment', url: 'https://mde.maryland.gov/', tel: '866-633-4686', anon: true } },
  Massachusetts: { both: { name: 'Massachusetts Department of Environmental Protection', url: 'https://www.mass.gov/info-details/filing-environmental-complaints', email: 'esf.hotline@mass.gov', tel: '888-846-5283' } },
  Michigan: {
    water: { name: 'Michigan EGLE, Clean Water Public Advocate', url: 'https://www.michigan.gov/egle/about/organization/clean-water-public-advocate/report', form: true, urgent: '800-292-4706' },
    sewage: { name: 'Michigan EGLE, Water Resources Division', url: 'https://mienviro.michigan.gov/nform/app/?allowAnonymous=true#/formversion/DB064372-46EA-44F2-A1B1-4CD3BB76AB62', form: true, urgent: '800-292-4706', anon: true },
  },
  Minnesota: {
    water: { name: 'Minnesota Department of Health, Drinking Water Protection', url: 'https://www.health.state.mn.us/communities/environment/water/org/contacttopic.html', tel: '651-201-4700' },
    sewage: { name: 'Minnesota Pollution Control Agency', url: 'https://www.pca.state.mn.us/about-mpca/environmental-complaint', form: true, tel: '651-296-6300' },
  },
  Mississippi: {
    water: { name: 'Mississippi State Department of Health, Bureau of Public Water Supply', url: 'https://msdh.ms.gov/watersupply', tel: '601-576-7518' },
    sewage: { name: 'Mississippi Department of Environmental Quality', url: 'https://www.mdeq.ms.gov/', tel: '601-961-5171', tip: 'Leave your contact details if you want to hear the result.' },
  },
  Missouri: { both: { name: 'Missouri Department of Natural Resources', url: 'https://dnr.mo.gov/reporting/environmental-concern', form: true, email: 'dnrwebcontact@dnr.mo.gov', tel: '800-361-4827', urgent: '573-634-2436' } },
  Montana: { both: { name: 'Montana Department of Environmental Quality', url: 'https://www.deq.mt.gov/about/ContactUs', form: true, tel: '406-444-0379' } },
  Nebraska: { both: { name: 'Nebraska Department of Water, Energy, and Environment', url: 'https://dwee.nebraska.gov/about/contact-us/report-environmental-pollution-problem-or-complaint', form: true, email: 'DWEE.problem@nebraska.gov', tel: '402-471-2186' } },
  Nevada: { both: { name: 'Nevada Division of Environmental Protection', url: 'https://ndep.nv.gov/', tel: '775-687-4670', tip: 'Las Vegas office: 702-668-3900.' } },
  'New Hampshire': {
    water: { name: 'New Hampshire DES, Drinking Water', url: 'https://www.des.nh.gov/complaints', form: true, tel: '603-271-2513' },
    sewage: { name: 'New Hampshire DES, Wastewater', url: 'https://www.des.nh.gov/complaints', form: true, tel: '603-271-3908', tip: 'It asks people to try the town health officer first.' },
  },
  'New Jersey': { both: { name: 'New Jersey Department of Environmental Protection', url: 'https://nj.gov/dep/enforcement/contact-intro.html', tip: 'The page shows the hotline and the Contact DEP form.' } },
  'New Mexico': { both: { name: 'New Mexico Environment Department', url: 'https://ents.web.env.nm.gov/public/INCIDENT_HDR_add.php', form: true, tel: '800-219-6157', urgent: '505-827-9329' } },
  'New York': {
    water: { name: 'New York State Department of Health, Bureau of Water Supply Protection', url: 'https://health.ny.gov/environmental/water/drinking/', email: 'bpwsp@health.ny.gov', tip: 'The county health department usually handles it. Ask the state office to send it there.' },
    sewage: { name: 'New York State Department of Environmental Conservation', url: 'https://dec.ny.gov/environmental-protection/report-a-problem', tel: '1-844-332-3267', tip: 'A dispatcher answers day and night.' },
  },
  'North Carolina': {
    water: { name: 'North Carolina DEQ, Public Water Supply Section', url: 'https://www.deq.nc.gov/contact/regional-offices', tel: '919-707-9100', tip: 'The regional office for your county takes the complaint.' },
    sewage: { name: 'North Carolina DEQ, Water Quality Regional Operations', url: 'https://www.deq.nc.gov/contact/regional-offices', tel: '919-707-9129', tip: 'The regional office for your county takes the complaint.' },
  },
  'North Dakota': {
    water: { name: 'North Dakota DEQ, Division of Municipal Facilities', url: 'https://deq.nd.gov/', email: 'deq@nd.gov', tel: '701-328-5211' },
    sewage: { name: 'North Dakota DEQ, Division of Water Quality', url: 'https://deq.nd.gov/', email: 'deq@nd.gov', tel: '701-328-5210', urgent: '1-833-997-7455' },
  },
  Ohio: { both: { name: 'Ohio Environmental Protection Agency', url: 'https://epa.ohio.gov/', tel: '614-644-3020', tip: 'District offices take complaints. Southeast: 800-686-7330. Northwest: 800-686-6930. Southwest: 800-686-8930. Northeast: 800-686-6330.' } },
  Oklahoma: { both: { name: 'Oklahoma Department of Environmental Quality', url: 'https://okdeq.my.site.com/s/complaint-form', form: true, tel: '800-522-0206', urgent: '800-522-0206', days: 7, anon: true } },
  Oregon: {
    water: { name: 'Oregon Health Authority, Drinking Water Services', url: 'https://www.oregon.gov/oha/PH/HEALTHYENVIRONMENTS/DRINKINGWATER/', email: 'info.drinkingwater@odhsoha.oregon.gov', tel: '971-673-0405' },
    sewage: { name: 'Oregon Department of Environmental Quality', url: 'https://ordeq.org/complaintsform', form: true, tel: '1-888-997-7888' },
  },
  Pennsylvania: { both: { name: 'Pennsylvania Department of Environmental Protection', url: 'https://greenport.pa.gov/obPublic/EnvironmentalComplaintForm', form: true, tel: '866-255-5158', urgent: '800-541-2050', anon: true } },
  'Rhode Island': {
    water: { name: 'Rhode Island Department of Health, Center for Drinking Water Quality', url: 'https://health.ri.gov/drinking-water-quality/contact-us', email: 'DOH.RIDWQ@health.ri.gov', tel: '401-222-6867', urgent: '401-276-8046' },
    sewage: { name: 'Rhode Island Department of Environmental Management', url: 'https://dem.ri.gov/', email: 'DEM.Compliance2@dem.ri.gov', tel: '401-222-4700', urgent: '401-222-3070' },
  },
  'South Carolina': { both: { name: 'South Carolina Department of Environmental Services', url: 'https://des.sc.gov/report-it', form: true } },
  'South Dakota': {
    water: { name: 'South Dakota DANR, Drinking Water Program', url: 'https://danr.sd.gov/OfficeOfWater/DrinkingWater/', email: 'DANRmail@state.sd.us', tel: '605-773-3754' },
    sewage: { name: 'South Dakota DANR, Surface Water Quality', url: 'https://danr.sd.gov/OfficeOfWater/SurfaceWaterQuality/swdpermitting/default.aspx', email: 'DANRmail@state.sd.us', tel: '605-773-3351' },
  },
  Tennessee: { both: { name: 'Tennessee Department of Environment and Conservation', url: 'https://www.tn.gov/content/tn/environment/contacts/ask-tdec-questions.html', form: true, tel: '888-891-8332' } },
  Texas: { both: { name: 'Texas Commission on Environmental Quality', url: 'https://www.surveymonkey.com/r/Environmental_Complaints', form: true, email: 'complaint@tceq.texas.gov' } },
  Utah: {
    water: { name: 'Utah Division of Drinking Water', url: 'https://deq.utah.gov/general/report-an-incident', tel: '801-536-4200', urgent: '801-560-8456' },
    sewage: { name: 'Utah Division of Water Quality', url: 'https://deq.utah.gov/general/report-an-incident', tel: '801-536-4300', urgent: '801-536-4123' },
  },
  Vermont: {
    water: { name: 'Vermont Drinking Water and Groundwater Protection Division', url: 'https://dec.vermont.gov/water/contacts', tel: '802-828-1535' },
    sewage: { name: 'Vermont Agency of Natural Resources, Enforcement', url: 'https://anr.vermont.gov/anr/node/1404', tel: '802-828-1254', anon: true },
  },
  Virginia: {
    water: { name: 'Virginia Department of Health, Office of Drinking Water', url: 'https://www.vdh.virginia.gov/drinking-water/contact-us/', tip: 'The field office takes the complaint. Richmond: 804-864-7925. Norfolk: 757-683-2000. Culpeper: 540-829-7340. Lexington: 540-463-7136. Danville: 434-836-8416. Abingdon: 276-739-8587.' },
    sewage: { name: 'Virginia Department of Environmental Quality', url: 'https://www.deq.virginia.gov/news-info/contact-us', tel: '1-800-592-5482' },
  },
  Washington: {
    water: { name: 'Washington State Department of Health, Office of Drinking Water', url: 'https://doh.wa.gov/CommunityandEnvironment/DrinkingWater/OfficesandStaff', email: 'ODW.Mail@doh.wa.gov', tel: '360-236-3100' },
    sewage: { name: 'Washington State Department of Ecology', url: 'https://ecology.wa.gov/footer-pages/report-an-environmental-issue/statewide-reporting-form-erts', form: true, urgent: '1-800-645-7911' },
  },
  'West Virginia': {
    water: { name: 'West Virginia Office of Environmental Health Services', url: 'https://oehs.wvdhhr.org/eed/district-offices', tel: '304-558-2981', tip: 'District offices: Beckley 304-256-6666, Fairmont 304-368-2530, Kearneysville 304-725-9453.' },
    sewage: { name: 'West Virginia DEP, Environmental Enforcement', url: 'https://apps.dep.wv.gov/dwwm/oee/complaint.cfm', form: true, tel: '304-926-0499', urgent: '1-800-642-3074' },
  },
  Wisconsin: { both: { name: 'Wisconsin Department of Natural Resources', url: 'https://dnr.wisconsin.gov/contact/hotline.html', form: true, tel: '1-800-847-9367', anon: true } },
  Wyoming: {
    water: { name: 'U.S. Environmental Protection Agency, Region 8 Drinking Water', url: 'https://19january2025snapshot.epa.gov/region8-waterops/forms/contact-us-about-drinking-water-wyoming-or-tribal-lands-epa-region-8', urgent: '303-312-6327', tip: 'EPA itself enforces drinking water law in Wyoming. The number is for after hours.' },
    sewage: { name: 'Wyoming Department of Environmental Quality', url: 'https://forms.gle/jLwCePXTZVSwSz8E7', form: true, tel: '307-777-7501' },
  },
  Guam: { both: { name: 'Guam Environmental Protection Agency', url: 'https://epa.guam.gov/report/', form: true, tel: '671-588-4751' } },
  'Puerto Rico': {
    water: { name: 'Departamento de Salud, Sección de Agua Potable', url: 'https://www.salud.pr.gov/CMS/612', email: 'contactus@salud.pr.gov', tel: '787-765-2929' },
    sewage: { name: 'Departamento de Recursos Naturales y Ambientales', url: 'https://www.drna.pr.gov/', tel: '787-230-5550' },
  },
  'U.S. Virgin Islands': { both: { name: 'Department of Planning and Natural Resources, Division of Environmental Protection', url: 'https://dpnr.vi.gov/contact/anonymous-tips/', tel: '340-774-3320', anon: true, tip: 'St. Croix office: 340-773-1082.' } },
  'Northern Mariana Islands': { both: { name: 'CNMI Division of Environmental Quality', url: 'https://www.deq.gov.mp/safe-drinking-water.html', tel: '670-664-8500' } },
  'American Samoa': { both: { name: 'American Samoa Environmental Protection Agency', url: 'https://www.epa.as.gov/' } },
};

// 州消防局：联邦消防署的名单（usfa.fema.gov/pocs，2026-12-23 读）。只写读到的电话和网址。
// 夏威夷名单上写的是檀香山消防局；波多黎各、维尔京、北马里亚纳、萨摩亚名单上没有，只能找当地消防队。
const FIRE = {
  Alabama: ['334-241-4166', 'firemarshal.alabama.gov'], Alaska: ['', 'dps.alaska.gov/fire'], Arizona: ['602-771-1400', 'dffm.az.gov/fire-marshals-office'],
  Arkansas: ['501-618-8000'], California: ['916-568-2990', 'osfm.fire.ca.gov'], Colorado: ['303-239-4600', 'dfpc.colorado.gov'], Connecticut: ['860-713-5750'],
  Delaware: ['302-739-4447', 'statefiremarshal.delaware.gov'], 'District of Columbia': ['202-727-1600', 'fems.dc.gov/page/office-fire-marshal'],
  Florida: ['850-413-3698', 'myfloridacfo.com/division/sfm'], Georgia: ['404-656-2070', 'oci.georgia.gov'], Guam: ['671-472-3304', 'gfd.guam.gov'],
  Hawaii: ['808-723-7139', 'fire.honolulu.gov'], Idaho: ['208-334-4370', 'doi.idaho.gov/sfm'], Illinois: ['217-785-0969', 'sfm.illinois.gov'], Indiana: ['317-232-2222', 'in.gov/dhs'],
  Iowa: ['515-725-6145'], Kansas: ['785-296-3401', 'firemarshal.ks.gov'], Kentucky: ['502-573-0382', 'ksfm.ky.gov'], Louisiana: ['225-925-4911', 'sfm.dps.louisiana.gov'],
  Maine: ['207-626-3880', 'maine.gov/dps/fmo'], Maryland: ['410-653-8980'], Massachusetts: ['978-567-3100'], Michigan: ['517-241-8847'], Minnesota: ['651-201-7202'],
  Mississippi: ['601-359-1061'], Missouri: ['573-751-2930', 'dfs.dps.mo.gov'], Montana: ['406-771-1510'], Nebraska: ['402-471-9471', 'sfm.nebraska.gov'], Nevada: ['775-684-7525', 'fire.nv.gov'],
  'New Hampshire': ['603-223-4289'], 'New Jersey': ['609-633-6106', 'nj.gov/dca/divisions/dfs'], 'New Mexico': ['505-476-0165'], 'New York': ['518-474-6746', 'dhses.ny.gov/ofpc'],
  'North Carolina': ['919-647-0000', 'ncosfm.gov'], 'North Dakota': ['701-328-5555'], Ohio: ['614-752-8200'], Oklahoma: ['405-522-5005', 'oklahoma.gov/fire.html'], Oregon: ['503-378-3473'],
  Pennsylvania: ['717-651-2201', 'osfc.pa.gov'], 'Rhode Island': ['401-889-5555', 'fire-marshal.ri.gov'], 'South Carolina': ['803-896-9800', 'statefire.llr.sc.gov'], 'South Dakota': ['605-773-3562'],
  Tennessee: ['615-741-2241', 'tn.gov/commerce/fire-prevention.html'], Texas: ['512-676-6000', 'tdi.texas.gov/fire'], Utah: ['801-256-2383', 'firemarshal.utah.gov'], Vermont: ['802-479-7561', 'firesafety.vermont.gov'],
  Virginia: ['804-371-0220'], Washington: ['360-596-4000', 'wsp.wa.gov/state-fire-marshals-office'], 'West Virginia': ['304-558-2191', 'firemarshal.wv.gov'], Wisconsin: ['608-266-1671'], Wyoming: ['307-777-7288', 'wsfm.wyo.gov'],
};
const FIRE_NAME = { 'District of Columbia': 'DC Office of the Fire Marshal', Hawaii: 'Honolulu Fire Department', Guam: 'Guam Fire Department' };

/** 收举报的部门。消防和建筑先归当地，返回 null（页面给查当地部门的链接）。 @returns {Office | null} */
export function hazardOffice(state, kind) {
  const s = STATE_OFFICES[state];
  return (kind === 'water' || kind === 'sewage') && s ? s[kind] ?? s.both ?? null : null;
}

/** 州一级的消防部门。 @returns {{ name: string, tel: string, url: string } | null} */
export function fireMarshal(state) {
  const f = FIRE[state];
  return f ? { name: FIRE_NAME[state] ?? `${state} State Fire Marshal`, tel: f[0], url: f[1] ? `https://${f[1]}` : '' } : null;
}

/** 联邦环保局的举报表：州里不管时用。 */
export const EPA_FORM = 'https://echo.epa.gov/report-environmental-violations';
export const HAZARD_STATES = Object.keys(STATE_OFFICES).sort();
