import { MapPin, Search, Sparkles } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '../../components/Modal';
import {
  BD_DISTRICT_MAP,
  BD_DIVISIONS,
  BdLocationEntry,
  searchBdLocations,
} from '../../data/bdLocations';
import { formatBdt } from '../../utils/currency';
import { EmployeeDetailRecord } from './EmployeeDetailsView';

const DESIGNATIONS = [
  'Senior Sewing Operator',
  'Junior Sewing Operator',
  'Master Cutting Operator',
  'Knitting Technician',
  'Quality Finishing Lead',
  'Line Supervisor',
  'Sales Man',
  'Showroom Manager',
  'Storekeeper',
  'Merchandiser',
  'Furnace Shift Engineer',
  'HR Executive',
  'Accounts Officer',
  'Admin Officer',
];

const DEPARTMENTS = [
  'Production',
  'Sales & Showroom',
  'Merchandising',
  'Quality Control',
  'Warehouse & Inventory',
  'Human Resources',
  'Finance & Accounts',
  'Maintenance & Utility',
  'Smelting & Plant',
  'Logistics & Dispatch',
  'IT & Admin',
];

const FLOORS = [
  'Ground Floor (G)',
  'Floor 1',
  'Floor 2',
  'Floor 3',
  'Floor 4',
  'Floor 5',
  'Showroom Level',
  'Plant Bay A',
  'Plant Bay B',
];

const LINES = [
  'Line-01',
  'Line-02',
  'Line-03',
  'Line-04',
  'Line-05',
  'Line-06',
  'Line-07',
  'Line-08',
  'Cutting Table A',
  'Finishing Belt 1',
  'Showroom Counter 1',
  'N/A',
];

const EMPLOYEE_SKILLS = [
  'Single Needle Lockstitch',
  'Overlock / Serger',
  'Flatlock Machine',
  'Buttonhole & Bartack',
  'Pattern & CAD Cutting',
  'Quality Inspection (AQL)',
  'Knitting Machine Ops',
  'Dyeing & Washing',
  'POS & Retail Sales',
  'Inventory & Barcode Scanning',
  'Forklift & Warehouse Ops',
  'Boiler / Electrical Maintenance',
  'ERP & Accounts Operations',
];

const WAREHOUSES_SHOWROOMS = [
  'WH-BULK (Central Warehouse)',
  'SR-RETAIL (Dhaka Gulshan Flagship)',
  '007_FERRARI (Meherpur Hub) RT',
  'Chattogram Agrabad Depot',
  'Gazipur Factory Unit 1',
  'Narayanganj Spinning Mill',
  'Sylhet Zindabazar Showroom',
];

const ASSIGNED_SHIFTS = [
  'Regular Shift (08:00 - 17:00)',
  'Showroom (10:00 - 22:00)',
  'Morning Shift A (06:00 - 14:00)',
  'Afternoon Shift B (14:00 - 22:00)',
  'Night Shift C (22:00 - 06:00)',
];

const EMPLOYEE_TYPES = [
  'Permanent',
  'Probationary',
  'Contractual',
  'Salesman',
  'Worker / Operator',
  'Staff / Officer',
  'Intern',
];

const RELATIONS = ['Father', 'Mother', 'Spouse', 'Brother', 'Sister', 'Uncle', 'Guardian'];

interface EnrollEmployeeModalProps {
  open: boolean;
  onClose: () => void;
  nextEmployeeCode: string;
  nextBiometricId: string;
  companyCode: string;
  onEnroll: (emp: EmployeeDetailRecord, files: File[]) => void;
}

export const EnrollEmployeeModal: React.FC<EnrollEmployeeModalProps> = ({
  open,
  onClose,
  nextEmployeeCode,
  nextBiometricId,
  companyCode,
  onEnroll,
}) => {
  // Personal Information
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+88017');
  const [nidPassport, setNidPassport] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED'>('ACTIVE');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [dateOfBirth, setDateOfBirth] = useState('1998-05-15');

  // Job Information
  const [designation, setDesignation] = useState(DESIGNATIONS[0]);
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [floor, setFloor] = useState(FLOORS[1]);
  const [line, setLine] = useState(LINES[0]);
  const [skills, setSkills] = useState(EMPLOYEE_SKILLS[0]);
  const [monthlySalary, setMonthlySalary] = useState<number>(12500);
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [warehouse, setWarehouse] = useState(WAREHOUSES_SHOWROOMS[0]);
  const [assignedShift, setAssignedShift] = useState(ASSIGNED_SHIFTS[0]);
  const [employeeType, setEmployeeType] = useState(EMPLOYEE_TYPES[0]);
  const [biometricId, setBiometricId] = useState(nextBiometricId);

  // Payment Type (Preserved)
  const [paymentType, setPaymentType] = useState<'CASH' | 'BANK' | 'MFS'>('CASH');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [walletNumber, setWalletNumber] = useState('');

  // Address & Bangladesh Geo Location Auto-Search
  const [geoQuery, setGeoQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [streetAddress, setStreetAddress] = useState('');
  const [division, setDivision] = useState('Dhaka');
  const [district, setDistrict] = useState('Dhaka');
  const [upazilaThana, setUpazilaThana] = useState('Mirpur Model Thana');
  const [postOffice, setPostOffice] = useState('Mirpur TSO (1216)');
  const [unionWard, setUnionWard] = useState('Mirpur DOHS');
  const [village, setVillage] = useState('');

  // Emergency Contact & Nominee
  const [contactName, setContactName] = useState('');
  const [relation, setRelation] = useState('Father');
  const [contactPhone, setContactPhone] = useState('');
  const [nomineeName, setNomineeName] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  // Sync auto-generated biometric ID whenever modal opens or nextBiometricId changes
  useEffect(() => {
    if (open) {
      setBiometricId(nextBiometricId);
    }
  }, [open, nextBiometricId]);

  const geoSuggestions = useMemo(() => searchBdLocations(geoQuery, 10), [geoQuery]);

  const districtsForDivision = useMemo(
    () => (BD_DISTRICT_MAP[division] || []).map((d) => d.district),
    [division]
  );

  const composedLocation = useMemo(() => {
    return [village, unionWard, postOffice, upazilaThana, district, division]
      .filter((p) => p && p.trim().length > 0)
      .join(', ');
  }, [village, unionWard, postOffice, upazilaThana, district, division]);

  const applyGeoSuggestion = (item: BdLocationEntry) => {
    setDivision(item.division);
    setDistrict(item.district);
    setUpazilaThana(item.upazilaThana);
    setPostOffice(`${item.postOffice} (${item.postCode})`);
    setUnionWard(item.unionWard);
    if (!streetAddress.trim()) {
      setStreetAddress(`${item.unionWard}, ${item.upazilaThana}`);
    }
    setGeoQuery(`${item.unionWard}, ${item.upazilaThana}, ${item.district} (${item.postCode})`);
    setShowSuggestions(false);
  };

  const handleDivisionChange = (nextDiv: string) => {
    setDivision(nextDiv);
    const list = BD_DISTRICT_MAP[nextDiv] || [];
    if (list[0]) {
      setDistrict(list[0].district);
      const firstUpz = list[0].upazilas[0];
      if (firstUpz) {
        setUpazilaThana(firstUpz.name);
        setPostOffice(`${firstUpz.postOffice} (${firstUpz.postCode})`);
        setUnionWard(firstUpz.unions[0] || '');
      }
    }
  };

  const handleDistrictChange = (nextDist: string) => {
    setDistrict(nextDist);
    const found = (BD_DISTRICT_MAP[division] || []).find((d) => d.district === nextDist);
    const firstUpz = found?.upazilas[0];
    if (firstUpz) {
      setUpazilaThana(firstUpz.name);
      setPostOffice(`${firstUpz.postOffice} (${firstUpz.postCode})`);
      setUnionWard(firstUpz.unions[0] || '');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    const gross = Math.max(0, Number(monthlySalary) || 12500);
    const basic = Math.round(gross * 0.55);
    const sectionMap =
      department === 'Production'
        ? 'SEWING'
        : department === 'Sales & Showroom'
          ? 'SALES'
          : department.toUpperCase().slice(0, 10);

    const newEmp: EmployeeDetailRecord = {
      id: `emp-${Date.now()}`,
      code: nextEmployeeCode,
      barcodeUid: `HID-${nextEmployeeCode}`,
      companyCode,
      name: fullName.trim(),
      email: email.trim() || `${nextEmployeeCode.toLowerCase()}@enterprise-ltd.com`,
      phone: phone.trim(),
      nidPassport: nidPassport.trim(),
      status,
      gender,
      bloodGroup,
      dateOfBirth,
      designation,
      department,
      section: sectionMap,
      grade: employeeType === 'Staff / Officer' ? 'E1' : 'G4',
      floor,
      line,
      skills,
      basicBdt: basic,
      grossBdt: gross,
      joinDate: joiningDate,
      warehouse,
      assignedShift,
      employeeType,
      biometricDeviceId: biometricId.trim() || nextBiometricId,
      paymentType,
      bankAccountNumber: paymentType === 'BANK' ? bankAccountNumber.trim() : undefined,
      walletNumber: paymentType === 'MFS' ? walletNumber.trim() : undefined,
      streetAddress: streetAddress.trim() || `${unionWard}, ${upazilaThana}`,
      location: composedLocation,
      division,
      district,
      upazilaThana,
      postOffice,
      unionWard,
      village: village.trim(),
      emergencyContactName: contactName.trim(),
      emergencyRelation: relation,
      emergencyPhone: contactPhone.trim(),
      nomineeName: nomineeName.trim(),
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
      updatedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    };

    onEnroll(newEmp, files);

    // Reset form fields for next entry
    setFullName('');
    setEmail('');
    setNidPassport('');
    setStreetAddress('');
    setVillage('');
    setGeoQuery('');
    setContactName('');
    setContactPhone('');
    setNomineeName('');
    setBankAccountNumber('');
    setWalletNumber('');
    setFiles([]);
  };

  return (
    <Modal
      open={open}
      title="Enroll New Employee"
      subtitle={`Auto Employee Code: ${nextEmployeeCode} · Next Biometric Device ID: ${nextBiometricId}`}
      onClose={onClose}
      maxWidthClass="sm:max-w-5xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* SECTION 1: PERSONAL INFORMATION */}
        <section className="space-y-3">
          <div className="border-b border-slate-200 pb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            1. Personal Information
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Employee Code</span>
                <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-[#0071e3]">
                  <Sparkles className="h-2.5 w-2.5" /> Auto
                </span>
              </label>
              <input
                value={nextEmployeeCode}
                readOnly
                className="erp-input bg-slate-100 font-mono font-bold text-[#1d1d1f]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name *</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Md Hasibul Islam"
                className="erp-input"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@enterprise-ltd.com"
                className="erp-input"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Phone Number *</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+8801711-000000"
                className="erp-input tabular-nums"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                National ID / Passport
              </label>
              <input
                value={nidPassport}
                onChange={(e) => setNidPassport(e.target.value)}
                placeholder="10 / 13 / 17-digit NID or Passport"
                className="erp-input font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED')}
                className="erp-input"
              >
                <option value="ACTIVE">Active</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="erp-input"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Blood Group</label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="erp-input"
              >
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="erp-input tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* SECTION 2: JOB INFORMATION & PAYMENT */}
        <section className="space-y-3">
          <div className="border-b border-slate-200 pb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            2. Job Information &amp; Salary Payment
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Designation</label>
              <select
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="erp-input"
              >
                {DESIGNATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="erp-input"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Floor</label>
              <select
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                className="erp-input"
              >
                {FLOORS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Line</label>
              <select
                value={line}
                onChange={(e) => setLine(e.target.value)}
                className="erp-input"
              >
                {LINES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Employee Skills
              </label>
              <select
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="erp-input"
              >
                {EMPLOYEE_SKILLS.map((sk) => (
                  <option key={sk} value={sk}>
                    {sk}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Monthly Salary (BDT)
              </label>
              <input
                type="number"
                min={0}
                value={monthlySalary}
                onChange={(e) => setMonthlySalary(Math.max(0, Number(e.target.value) || 0))}
                className="erp-input font-semibold tabular-nums"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Joining Date</label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="erp-input tabular-nums"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Warehouse / Showroom
              </label>
              <select
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value)}
                className="erp-input"
              >
                {WAREHOUSES_SHOWROOMS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Assigned Shift
              </label>
              <select
                value={assignedShift}
                onChange={(e) => setAssignedShift(e.target.value)}
                className="erp-input"
              >
                {ASSIGNED_SHIFTS.map((sh) => (
                  <option key={sh} value={sh}>
                    {sh}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Type</label>
              <select
                value={employeeType}
                onChange={(e) => setEmployeeType(e.target.value)}
                className="erp-input"
              >
                {EMPLOYEE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Biometric Device ID</span>
                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  Auto Next
                </span>
              </label>
              <input
                value={biometricId}
                onChange={(e) => setBiometricId(e.target.value)}
                className="erp-input font-mono font-bold tabular-nums"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Payment Type</label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as 'CASH' | 'BANK' | 'MFS')}
                className="erp-input"
              >
                <option value="CASH">Cash</option>
                <option value="BANK">Bank</option>
                <option value="MFS">MFS</option>
              </select>
            </div>

            {paymentType === 'BANK' && (
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Bank Account Number *
                </label>
                <input
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder="e.g., 10293847561201"
                  className="erp-input font-mono"
                  required
                />
              </div>
            )}
            {paymentType === 'MFS' && (
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Wallet Number *
                </label>
                <input
                  value={walletNumber}
                  onChange={(e) => setWalletNumber(e.target.value)}
                  placeholder="e.g., 01711-000000 (bKash / Nagad / Rocket)"
                  className="erp-input font-mono"
                  required
                />
              </div>
            )}
          </div>
        </section>

        {/* SECTION 3: ADDRESS & BANGLADESH GEO AUTO-SEARCH */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-[#0071e3]" />
              3. Street Address &amp; Location (All 64 Bangladesh Districts Auto-Search)
            </span>
          </div>

          {/* Instant Bangladesh Location Auto-Search */}
          <div className="relative">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Quick Auto-Search (Type any District, Upazila, Thana, Post Office, Union, or Postal Code)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0071e3]" />
              <input
                type="text"
                value={geoQuery}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setGeoQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search e.g. Meherpur, Gangni, Mirpur, Savar, Gazipur, Chattogram, 1216..."
                className="erp-input pl-9"
              />
            </div>

            {showSuggestions && geoSuggestions.length > 0 && (
              <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                {geoSuggestions.map((item, idx) => (
                  <button
                    key={`${item.district}-${item.upazilaThana}-${item.unionWard}-${idx}`}
                    type="button"
                    onClick={() => applyGeoSuggestion(item)}
                    className="flex w-full items-center justify-between border-b border-slate-100 px-3.5 py-2 text-left text-xs hover:bg-blue-50"
                  >
                    <div>
                      <div className="font-semibold text-[#1d1d1f]">
                        {item.unionWard} · {item.upazilaThana}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        PO: {item.postOffice} ({item.postCode}) · District: {item.district} · Division:{' '}
                        {item.division}
                      </div>
                    </div>
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0071e3]">
                      {item.postCode}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Division</label>
              <select
                value={division}
                onChange={(e) => handleDivisionChange(e.target.value)}
                className="erp-input"
              >
                {BD_DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">District</label>
              <select
                value={district}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="erp-input"
              >
                {districtsForDivision.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Upazila / Thana
              </label>
              <input
                value={upazilaThana}
                onChange={(e) => setUpazilaThana(e.target.value)}
                placeholder="e.g., Savar / Mirpur Model Thana"
                className="erp-input"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Post Office</label>
              <input
                value={postOffice}
                onChange={(e) => setPostOffice(e.target.value)}
                placeholder="e.g., Mirpur TSO (1216)"
                className="erp-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Union / Ward</label>
              <input
                value={unionWard}
                onChange={(e) => setUnionWard(e.target.value)}
                placeholder="e.g., Amjhupi / Mirpur DOHS"
                className="erp-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Village</label>
              <input
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="e.g., North Para / Sector-07"
                className="erp-input"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Street Address
              </label>
              <input
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="House, Road, Block"
                className="erp-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Location (Auto-Composed)
              </label>
              <input
                value={composedLocation}
                readOnly
                className="erp-input bg-slate-50 text-slate-700"
              />
            </div>
          </div>
        </section>

        {/* SECTION 4: EMERGENCY CONTACT, NOMINEE & ATTACHMENTS */}
        <section className="space-y-3">
          <div className="border-b border-slate-200 pb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            4. Emergency Contact, Nominee &amp; Documents
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Contact Name</label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g., Abdul Karim"
                className="erp-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Relation</label>
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="erp-input"
              >
                {RELATIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Contact Phone Number
              </label>
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+8801811-223344"
                className="erp-input tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Nominee Name</label>
              <input
                value={nomineeName}
                onChange={(e) => setNomineeName(e.target.value)}
                placeholder="e.g., Rahima Begum"
                className="erp-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Attach NID / Photo / Appointment Docs (PDF / Image)
            </label>
            <input
              type="file"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="erp-input"
            />
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-blue-50/80 px-3.5 py-2.5 text-xs font-semibold text-[#0071e3]">
          <span>
            Monthly Gross: {formatBdt(monthlySalary)} · Basic (55%):{' '}
            {formatBdt(Math.round(monthlySalary * 0.55))}
          </span>
          <span className="font-mono">
            HID Badge: HID-{nextEmployeeCode} · Biometric ID: {biometricId}
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="erp-btn-secondary">
            Cancel
          </button>
          <button type="submit" className="erp-btn-primary">
            Enroll Employee
          </button>
        </div>
      </form>
    </Modal>
  );
};
