import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, where } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { 
  Car, 
  TrendingUp, 
  DollarSign, 
  Trash2, 
  Activity, 
  AlertTriangle, 
  Calendar as CalendarIcon, 
  FileText, 
  Image as ImageIcon, 
  Edit3, 
  X, 
  StickyNote, 
  Check, 
  Upload,
  BarChart3,
  Shield,
  Leaf,
  Wrench,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { AddToCalendarButton } from '../components/AddToCalendarButton';
import { RenewalCalendar } from '../components/RenewalCalendar';
import { createEventFromDeadline, createEventFromRepair } from '../utils/calendarUtils';

export default function Dashboard() {
  const { currentUser, familyMembers } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [bills, setBills] = useState([]);
  const [repairs, setRepairs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVehicleId, setSelectedVehicleId] = useState('all');
  const [dashboardTab, setDashboardTab] = useState('analytics'); // 'analytics' | 'calendar'
  
  // Add Vehicle form state
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicleName, setNewVehicleName] = useState('');
  const [newVehicleModel, setNewVehicleModel] = useState('');
  const [newVehicleQrUrl, setNewVehicleQrUrl] = useState('');
  
  // 1. Revenue Licence
  const [newRevenueLicenseExpiry, setNewRevenueLicenseExpiry] = useState('');
  const [newRevenueLicenseNotes, setNewRevenueLicenseNotes] = useState('');
  const [newRevenueLicenseImageUrl, setNewRevenueLicenseImageUrl] = useState('');

  // 2. Insurance
  const [newInsuranceExpiry, setNewInsuranceExpiry] = useState('');
  const [newInsuranceNotes, setNewInsuranceNotes] = useState('');
  const [newInsuranceImageUrl, setNewInsuranceImageUrl] = useState('');

  // 3. Emission Test
  const [newRequiresEmissionTest, setNewRequiresEmissionTest] = useState(true);
  const [newEmissionTestExpiry, setNewEmissionTestExpiry] = useState('');
  const [newEmissionTestNotes, setNewEmissionTestNotes] = useState('');
  const [newEmissionTestImageUrl, setNewEmissionTestImageUrl] = useState('');

  // Edit Vehicle state
  const [isEditingVehicle, setIsEditingVehicle] = useState(false);
  const [editVehicleName, setEditVehicleName] = useState('');
  const [editVehicleModel, setEditVehicleModel] = useState('');
  const [editVehicleQrUrl, setEditVehicleQrUrl] = useState('');
  
  const [editRevenueLicenseExpiry, setEditRevenueLicenseExpiry] = useState('');
  const [editRevenueLicenseNotes, setEditRevenueLicenseNotes] = useState('');
  const [editRevenueLicenseImageUrl, setEditRevenueLicenseImageUrl] = useState('');

  const [editInsuranceExpiry, setEditInsuranceExpiry] = useState('');
  const [editInsuranceNotes, setEditInsuranceNotes] = useState('');
  const [editInsuranceImageUrl, setEditInsuranceImageUrl] = useState('');

  const [editRequiresEmissionTest, setEditRequiresEmissionTest] = useState(true);
  const [editEmissionTestExpiry, setEditEmissionTestExpiry] = useState('');
  const [editEmissionTestNotes, setEditEmissionTestNotes] = useState('');
  const [editEmissionTestImageUrl, setEditEmissionTestImageUrl] = useState('');
  const [savingVehicle, setSavingVehicle] = useState(false);

  // Add Repair form state
  const [showAddRepair, setShowAddRepair] = useState(false);
  const [repairTitle, setRepairTitle] = useState('');
  const [repairDueDate, setRepairDueDate] = useState('');
  const [repairDueMileage, setRepairDueMileage] = useState('');
  const [repairPriority, setRepairPriority] = useState('medium'); // 'low' | 'medium' | 'high'
  const [repairEstimatedCost, setRepairEstimatedCost] = useState('');
  const [repairNotes, setRepairNotes] = useState('');
  const [savingRepair, setSavingRepair] = useState(false);

  // Full-screen image preview lightbox
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [previewImageTitle, setPreviewImageTitle] = useState('');

  useEffect(() => {
    async function fetchData() {
      if (!currentUser || !familyMembers || familyMembers.length === 0) return;
      try {
        setLoading(true);
        // Fetch vehicles for all family members
        const vQuery = query(collection(db, 'vehicles'), where('userId', 'in', familyMembers));
        const vSnapshot = await getDocs(vQuery);
        let vData = vSnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
        setVehicles(vData);

        // Fetch bills for all family members
        const bQuery = query(collection(db, 'bills'), where('userId', 'in', familyMembers));
        const bSnapshot = await getDocs(bQuery);
        const bData = bSnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
        bData.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
        setBills(bData);

        // Fetch repairs for all family members
        const rQuery = query(collection(db, 'repairs'), where('userId', 'in', familyMembers));
        const rSnapshot = await getDocs(rQuery);
        const rData = rSnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
        rData.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        setRepairs(rData);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [currentUser, familyMembers]);

  // Compress & convert selected local image file into Data URL
  const handleImageFile = (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
        setter(dataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    if (!newVehicleName || !newVehicleModel) return;
    
    try {
      const newV = { 
        name: newVehicleName, 
        model: newVehicleModel, 
        qrUrl: newVehicleQrUrl || '', 
        // 1. Revenue Licence
        revenueLicenseExpiry: newRevenueLicenseExpiry || '',
        revenueLicenseNotes: newRevenueLicenseNotes || '',
        revenueLicenseImageUrl: newRevenueLicenseImageUrl || '',
        // 2. Insurance
        insuranceExpiry: newInsuranceExpiry || '',
        insuranceNotes: newInsuranceNotes || '',
        insuranceImageUrl: newInsuranceImageUrl || '',
        // 3. Emission Test
        requiresEmissionTest: newRequiresEmissionTest,
        emissionTestExpiry: newRequiresEmissionTest ? (newEmissionTestExpiry || '') : '',
        emissionTestNotes: newRequiresEmissionTest ? (newEmissionTestNotes || '') : '',
        emissionTestImageUrl: newRequiresEmissionTest ? (newEmissionTestImageUrl || '') : '',
        userId: currentUser.uid 
      };
      const docRef = await addDoc(collection(db, 'vehicles'), newV);
      setVehicles([...vehicles, { id: docRef.id, ...newV }]);
      setShowAddVehicle(false);
      
      // Reset inputs
      setNewVehicleName('');
      setNewVehicleModel('');
      setNewVehicleQrUrl('');
      setNewRevenueLicenseExpiry('');
      setNewRevenueLicenseNotes('');
      setNewRevenueLicenseImageUrl('');
      setNewInsuranceExpiry('');
      setNewInsuranceNotes('');
      setNewInsuranceImageUrl('');
      setNewRequiresEmissionTest(true);
      setNewEmissionTestExpiry('');
      setNewEmissionTestNotes('');
      setNewEmissionTestImageUrl('');

      setSelectedVehicleId(docRef.id);
    } catch (err) {
      console.error("Error adding vehicle:", err);
      alert("Failed to add vehicle. Make sure your Firestore Database is created!");
    }
  };

  const startEditVehicle = (v) => {
    if (!v) return;
    setEditVehicleName(v.name || '');
    setEditVehicleModel(v.model || '');
    setEditVehicleQrUrl(v.qrUrl || '');
    // Revenue
    setEditRevenueLicenseExpiry(v.revenueLicenseExpiry || '');
    setEditRevenueLicenseNotes(v.revenueLicenseNotes || '');
    setEditRevenueLicenseImageUrl(v.revenueLicenseImageUrl || '');
    // Insurance
    setEditInsuranceExpiry(v.insuranceExpiry || '');
    setEditInsuranceNotes(v.insuranceNotes || '');
    setEditInsuranceImageUrl(v.insuranceImageUrl || '');
    // Emission
    setEditRequiresEmissionTest(v.requiresEmissionTest !== false);
    setEditEmissionTestExpiry(v.emissionTestExpiry || '');
    setEditEmissionTestNotes(v.emissionTestNotes || '');
    setEditEmissionTestImageUrl(v.emissionTestImageUrl || '');

    setIsEditingVehicle(true);
  };

  const handleUpdateVehicle = async (e) => {
    e.preventDefault();
    if (!selectedVehicleId || selectedVehicleId === 'all') return;

    setSavingVehicle(true);
    try {
      const vRef = doc(db, 'vehicles', selectedVehicleId);
      const updatedFields = {
        name: editVehicleName,
        model: editVehicleModel,
        qrUrl: editVehicleQrUrl,
        revenueLicenseExpiry: editRevenueLicenseExpiry,
        revenueLicenseNotes: editRevenueLicenseNotes,
        revenueLicenseImageUrl: editRevenueLicenseImageUrl,
        insuranceExpiry: editInsuranceExpiry,
        insuranceNotes: editInsuranceNotes,
        insuranceImageUrl: editInsuranceImageUrl,
        requiresEmissionTest: editRequiresEmissionTest,
        emissionTestExpiry: editRequiresEmissionTest ? editEmissionTestExpiry : '',
        emissionTestNotes: editRequiresEmissionTest ? editEmissionTestNotes : '',
        emissionTestImageUrl: editRequiresEmissionTest ? editEmissionTestImageUrl : ''
      };
      await updateDoc(vRef, updatedFields);
      setVehicles(vehicles.map(v => v.id === selectedVehicleId ? { ...v, ...updatedFields } : v));
      setIsEditingVehicle(false);
    } catch (err) {
      console.error("Error updating vehicle details:", err);
      alert("Failed to update vehicle details. Please try again.");
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleDeleteVehicle = async () => {
    if (selectedVehicleId === 'all') return;
    if (!window.confirm("Are you sure you want to delete this vehicle?")) return;

    try {
      await deleteDoc(doc(db, 'vehicles', selectedVehicleId));
      setVehicles(vehicles.filter(v => v.id !== selectedVehicleId));
      setSelectedVehicleId('all');
      setIsEditingVehicle(false);
    } catch (err) {
      console.error("Error deleting vehicle:", err);
      alert("Failed to delete vehicle.");
    }
  };

  // Repairs Operations
  const handleAddRepair = async (e) => {
    e.preventDefault();
    if (!repairTitle || selectedVehicleId === 'all') return;

    setSavingRepair(true);
    try {
      const newRepair = {
        userId: currentUser.uid,
        vehicleId: selectedVehicleId,
        title: repairTitle,
        dueDate: repairDueDate || '',
        dueMileage: repairDueMileage ? parseFloat(repairDueMileage) : null,
        priority: repairPriority || 'medium',
        estimatedCost: repairEstimatedCost ? parseFloat(repairEstimatedCost) : null,
        notes: repairNotes || '',
        isCompleted: false,
        createdAt: new Date().toISOString()
      };
      const docRef = await addDoc(collection(db, 'repairs'), newRepair);
      setRepairs([{ id: docRef.id, ...newRepair }, ...repairs]);
      setRepairTitle('');
      setRepairDueDate('');
      setRepairDueMileage('');
      setRepairPriority('medium');
      setRepairEstimatedCost('');
      setRepairNotes('');
      setShowAddRepair(false);
    } catch (err) {
      console.error("Error adding repair reminder:", err);
      alert("Failed to add repair reminder.");
    } finally {
      setSavingRepair(false);
    }
  };

  const handleToggleRepair = async (repair) => {
    try {
      const updatedStatus = !repair.isCompleted;
      const rRef = doc(db, 'repairs', repair.id);
      await updateDoc(rRef, {
        isCompleted: updatedStatus,
        completedAt: updatedStatus ? new Date().toISOString() : null
      });
      setRepairs(repairs.map(r => r.id === repair.id ? { ...r, isCompleted: updatedStatus } : r));
    } catch (err) {
      console.error("Error updating repair status:", err);
    }
  };

  const handleDeleteRepair = async (repairId) => {
    if (!window.confirm("Delete this repair reminder?")) return;
    try {
      await deleteDoc(doc(db, 'repairs', repairId));
      setRepairs(repairs.filter(r => r.id !== repairId));
    } catch (err) {
      console.error("Error deleting repair reminder:", err);
    }
  };

  // Calculate deadline expiry status & days left (with 7-day threshold)
  const getDeadlineStatus = (expiryDateStr, isEmission = false, requiresEmissionTest = true) => {
    if (isEmission && requiresEmissionTest === false) {
      return {
        status: 'exempt',
        label: 'Exempt / Not Required',
        shortLabel: 'Exempt',
        color: 'var(--text-secondary)',
        bg: 'rgba(255, 255, 255, 0.04)',
        border: 'var(--surface-border)',
        days: null
      };
    }

    if (!expiryDateStr) {
      return {
        status: 'not_set',
        label: 'No Expiry Set',
        shortLabel: 'Not Set',
        color: 'var(--text-secondary)',
        bg: 'rgba(255, 255, 255, 0.05)',
        border: 'var(--surface-border)',
        days: null
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parts = expiryDateStr.split('-');
    if (parts.length !== 3) {
      return {
        status: 'not_set',
        label: 'Invalid Date',
        shortLabel: 'Invalid',
        color: 'var(--text-secondary)',
        bg: 'rgba(255, 255, 255, 0.05)',
        border: 'var(--surface-border)',
        days: null
      };
    }

    const [y, m, d] = parts.map(Number);
    const expiry = new Date(y, m - 1, d);
    expiry.setHours(0, 0, 0, 0);

    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      const absDays = Math.abs(diffDays);
      return {
        status: 'expired',
        label: `Expired ${absDays} day${absDays === 1 ? '' : 's'} ago`,
        shortLabel: 'Expired',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.18)',
        border: 'rgba(239, 68, 68, 0.45)',
        days: diffDays
      };
    } else if (diffDays === 0) {
      return {
        status: 'expiring_today',
        label: 'Expires Today!',
        shortLabel: 'Today',
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.22)',
        border: 'rgba(245, 158, 11, 0.5)',
        days: 0
      };
    } else if (diffDays <= 7) {
      return {
        status: 'urgent_7d',
        label: `Due in ${diffDays} day${diffDays === 1 ? '' : 's'} (Urgent)`,
        shortLabel: `${diffDays}d left!`,
        color: '#f97316',
        bg: 'rgba(249, 115, 22, 0.2)',
        border: 'rgba(249, 115, 22, 0.5)',
        days: diffDays
      };
    } else if (diffDays <= 30) {
      return {
        status: 'expiring_soon',
        label: `Expires in ${diffDays} days`,
        shortLabel: `Due in ${diffDays}d`,
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.15)',
        border: 'rgba(245, 158, 11, 0.4)',
        days: diffDays
      };
    } else {
      return {
        status: 'valid',
        label: `Valid (${diffDays} days left)`,
        shortLabel: 'Valid',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.15)',
        border: 'rgba(16, 185, 129, 0.4)',
        days: diffDays
      };
    }
  };

  const getRepairStatus = (dueDateStr) => {
    if (!dueDateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = dueDateStr.split('-').map(Number);
    const due = new Date(y, m - 1, d);
    due.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return { isOverdue: true, label: `Overdue by ${Math.abs(diffDays)}d`, color: '#ef4444' };
    } else if (diffDays === 0) {
      return { isOverdue: false, label: 'Due Today', color: '#f59e0b' };
    } else if (diffDays <= 7) {
      return { isOverdue: false, label: `Due in ${diffDays}d`, color: '#f97316' };
    } else {
      return { isOverdue: false, label: `Due in ${diffDays}d`, color: 'var(--text-secondary)' };
    }
  };

  if (loading) {
    return <div className="container animate-fade-in"><p>Loading dashboard...</p></div>;
  }

  // Compile active reminders for alert banner:
  // 1. Revenue Licences
  // 2. Insurances
  // 3. Emission Tests (if not exempt)
  // 4. Overdue or Urgent Repairs
  const activeReminders = [];

  vehicles.forEach(v => {
    // Revenue
    const revSt = getDeadlineStatus(v.revenueLicenseExpiry);
    if (['expired', 'expiring_today', 'urgent_7d', 'expiring_soon'].includes(revSt.status)) {
      activeReminders.push({
        id: `${v.id}-revenue`,
        vehicleId: v.id,
        vehicleName: v.name,
        vehicleModel: v.model,
        type: 'revenue',
        title: 'Revenue Licence',
        icon: '🚗',
        expiryDate: v.revenueLicenseExpiry,
        notes: v.revenueLicenseNotes,
        status: revSt,
        vehicle: v
      });
    }

    // Insurance
    const insSt = getDeadlineStatus(v.insuranceExpiry);
    if (['expired', 'expiring_today', 'urgent_7d', 'expiring_soon'].includes(insSt.status)) {
      activeReminders.push({
        id: `${v.id}-insurance`,
        vehicleId: v.id,
        vehicleName: v.name,
        vehicleModel: v.model,
        type: 'insurance',
        title: 'Vehicle Insurance',
        icon: '🛡️',
        expiryDate: v.insuranceExpiry,
        notes: v.insuranceNotes,
        status: insSt,
        vehicle: v
      });
    }

    // Emission
    if (v.requiresEmissionTest !== false) {
      const emSt = getDeadlineStatus(v.emissionTestExpiry, true, true);
      if (['expired', 'expiring_today', 'urgent_7d', 'expiring_soon'].includes(emSt.status)) {
        activeReminders.push({
          id: `${v.id}-emission`,
          vehicleId: v.id,
          vehicleName: v.name,
          vehicleModel: v.model,
          type: 'emission',
          title: 'Emission Test',
          icon: '🌿',
          expiryDate: v.emissionTestExpiry,
          notes: v.emissionTestNotes,
          status: emSt,
          vehicle: v
        });
      }
    }
  });

  // Pending repairs overdue or due in <= 7 days or High Priority
  repairs.filter(r => !r.isCompleted).forEach(r => {
    const v = vehicles.find(item => item.id === r.vehicleId);
    const rStatus = getRepairStatus(r.dueDate);
    const isOverdue = rStatus?.isOverdue;
    const isUrgent = r.priority === 'high' || (rStatus && !rStatus.isOverdue && rStatus.color === '#f97316');

    if (isOverdue || isUrgent) {
      activeReminders.push({
        id: `${r.id}-repair`,
        vehicleId: r.vehicleId,
        vehicleName: v?.name || 'Vehicle',
        vehicleModel: v?.model || '',
        type: 'repair',
        title: `Repair: ${r.title}`,
        icon: '🔧',
        expiryDate: r.dueDate || 'Urgent',
        notes: r.notes || (r.dueMileage ? `Target Mileage: ${r.dueMileage} km` : ''),
        status: {
          label: isOverdue ? rStatus.label : (r.priority === 'high' ? 'High Priority' : rStatus?.label),
          color: isOverdue ? '#ef4444' : '#f97316',
          bg: isOverdue ? 'rgba(239, 68, 68, 0.18)' : 'rgba(249, 115, 22, 0.2)',
          border: isOverdue ? 'rgba(239, 68, 68, 0.45)' : 'rgba(249, 115, 22, 0.5)'
        },
        repair: r,
        vehicle: v
      });
    }
  });

  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);

  // Filter bills & repairs for selected vehicle
  const filteredBills = selectedVehicleId === 'all' 
    ? bills 
    : bills.filter(b => b.vehicleId === selectedVehicleId);

  const vehicleRepairs = selectedVehicleId === 'all'
    ? repairs
    : repairs.filter(r => r.vehicleId === selectedVehicleId);

  const pendingRepairs = vehicleRepairs.filter(r => !r.isCompleted);
  const completedRepairs = vehicleRepairs.filter(r => r.isCompleted);

  // Group by month and calculate Fuel Economy
  const monthlyDataMap = {};
  const billsByVehicle = {};
  filteredBills.forEach(b => {
    if (!billsByVehicle[b.vehicleId]) billsByVehicle[b.vehicleId] = [];
    billsByVehicle[b.vehicleId].push(b);
  });

  Object.values(billsByVehicle).forEach(vehicleBills => {
    vehicleBills.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
    
    let lastFullTankOdometer = null;
    let accumulatedLiters = 0;

    vehicleBills.forEach(bill => {
      const month = new Date(bill.datetime).toLocaleString('default', { month: 'short', year: 'numeric' });
      if (!monthlyDataMap[month]) {
        monthlyDataMap[month] = { month, cost: 0, liters: 0, distanceDriven: 0, validLitersForKml: 0 };
      }
      
      monthlyDataMap[month].cost += bill.cost || 0;
      monthlyDataMap[month].liters += bill.liters || 0;
      
      const currentOdometer = bill.totalDistance;
      const isFullTank = bill.isFullTank === undefined ? true : bill.isFullTank;

      if (isFullTank) {
        if (lastFullTankOdometer !== null && currentOdometer > lastFullTankOdometer) {
          accumulatedLiters += bill.liters || 0;
          const distance = currentOdometer - lastFullTankOdometer;
          monthlyDataMap[month].distanceDriven += distance;
          monthlyDataMap[month].validLitersForKml += accumulatedLiters;
        }
        lastFullTankOdometer = currentOdometer;
        accumulatedLiters = 0;
      } else {
        if (lastFullTankOdometer !== null && currentOdometer > lastFullTankOdometer) {
          accumulatedLiters += bill.liters || 0;
        }
      }
    });
  });

  const chartData = Object.values(monthlyDataMap).map(data => {
    let kml = 0;
    if (data.validLitersForKml > 0) {
      kml = data.distanceDriven / data.validLitersForKml;
    }
    return { ...data, kml: parseFloat(kml.toFixed(2)) };
  });

  chartData.sort((a, b) => new Date(`1 ${a.month}`) - new Date(`1 ${b.month}`));

  const totalCost = chartData.reduce((sum, data) => sum + data.cost, 0);
  const totalLiters = chartData.reduce((sum, data) => sum + data.liters, 0);

  const openImageLightbox = (url, title) => {
    setPreviewImageUrl(url);
    setPreviewImageTitle(title || 'Document Image');
  };

  return (
    <div className="container animate-fade-in">
      {/* Top Header & Vehicle Filter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: 0 }}>
          <Car size={32} color="var(--primary)" />
          Dashboard
        </h2>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <select 
            className="form-input" 
            style={{ width: 'auto', minWidth: '180px' }}
            value={selectedVehicleId}
            onChange={(e) => {
              setSelectedVehicleId(e.target.value);
              setIsEditingVehicle(false);
              setShowAddRepair(false);
            }}
          >
            <option value="all">All Vehicles ({vehicles.length})</option>
            {vehicles.map(v => (
              <option key={v.id} value={v.id}>{v.name} ({v.model})</option>
            ))}
          </select>
          
          {selectedVehicleId !== 'all' && (
            <button 
              className="btn" 
              onClick={handleDeleteVehicle}
              style={{ padding: '0.5rem 1rem', background: 'var(--danger)', color: 'white' }}
              title="Delete Selected Vehicle"
            >
              <Trash2 size={16} />
            </button>
          )}

          <button 
            className="btn btn-primary" 
            onClick={() => {
              setShowAddVehicle(!showAddVehicle);
              setIsEditingVehicle(false);
            }}
            style={{ padding: '0.5rem 1rem' }}
          >
            {showAddVehicle ? 'Cancel' : '+ Add Vehicle'}
          </button>
        </div>
      </div>

      {/* Add New Vehicle Form */}
      {showAddVehicle && (
        <div className="glass-panel animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Add New Vehicle</h3>
          <form onSubmit={handleAddVehicle}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label className="form-label">Vehicle Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={newVehicleName} 
                  onChange={e => setNewVehicleName(e.target.value)} 
                  placeholder="e.g. Toyota Aqua" 
                  required 
                />
              </div>
              <div>
                <label className="form-label">Model/Year *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={newVehicleModel} 
                  onChange={e => setNewVehicleModel(e.target.value)} 
                  placeholder="e.g. 2018" 
                  required 
                />
              </div>
              <div>
                <label className="form-label">Fuel Pass QR URL (Optional)</label>
                <input 
                  type="url" 
                  className="form-input" 
                  value={newVehicleQrUrl} 
                  onChange={e => setNewVehicleQrUrl(e.target.value)} 
                  placeholder="e.g. https://..." 
                />
              </div>
            </div>

            {/* Compliance Deadlines Section */}
            <div style={{ 
              background: 'rgba(255, 255, 255, 0.02)', 
              padding: '1.25rem', 
              borderRadius: '12px', 
              border: '1px solid var(--surface-border)',
              marginBottom: '1rem'
            }}>
              <h4 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)' }}>
                Vehicle Compliance Deadlines (Different Renewal Dates)
              </h4>

              {/* 1. Revenue Licence */}
              <div style={{ marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--surface-border)' }}>
                <h5 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#f59e0b' }}>
                  <CalendarIcon size={16} /> 1. Revenue Licence Deadline
                </h5>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Expiration Date</label>
                    <input 
                      type="date" 
                      className="form-input" 
                      value={newRevenueLicenseExpiry} 
                      onChange={e => setNewRevenueLicenseExpiry(e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Licence Photo / Image</label>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={newRevenueLicenseImageUrl} 
                        onChange={e => setNewRevenueLicenseImageUrl(e.target.value)} 
                        placeholder="Image URL or choose file →" 
                        style={{ flex: 1 }}
                      />
                      <label className="btn" style={{ background: 'rgba(59, 130, 246, 0.2)', color: 'var(--primary)', cursor: 'pointer', padding: '0.4rem 0.6rem' }} title="Upload photo">
                        <Upload size={14} />
                        <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageFile(e, setNewRevenueLicenseImageUrl)} />
                      </label>
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: '0.5rem' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={newRevenueLicenseNotes} 
                    onChange={e => setNewRevenueLicenseNotes(e.target.value)} 
                    placeholder="Licence renewal notes (e.g. Divisional Secretariat, renewal slip, etc.)" 
                  />
                </div>
              </div>

              {/* 2. Insurance */}
              <div style={{ marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--surface-border)' }}>
                <h5 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#3b82f6' }}>
                  <Shield size={16} /> 2. Vehicle Insurance Deadline
                </h5>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Expiration Date</label>
                    <input 
                      type="date" 
                      className="form-input" 
                      value={newInsuranceExpiry} 
                      onChange={e => setNewInsuranceExpiry(e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Insurance Card / Document Image</label>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={newInsuranceImageUrl} 
                        onChange={e => setNewInsuranceImageUrl(e.target.value)} 
                        placeholder="Image URL or choose file →" 
                        style={{ flex: 1 }}
                      />
                      <label className="btn" style={{ background: 'rgba(59, 130, 246, 0.2)', color: 'var(--primary)', cursor: 'pointer', padding: '0.4rem 0.6rem' }} title="Upload photo">
                        <Upload size={14} />
                        <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageFile(e, setNewInsuranceImageUrl)} />
                      </label>
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: '0.5rem' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={newInsuranceNotes} 
                    onChange={e => setNewInsuranceNotes(e.target.value)} 
                    placeholder="Insurance notes (e.g. Ceylinco VIP, policy number, agent contact, comprehensive/third party)" 
                  />
                </div>
              </div>

              {/* 3. Emission Test */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#10b981' }}>
                    <Leaf size={16} /> 3. Vehicle Emission Test Deadline
                  </h5>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input 
                      type="checkbox" 
                      checked={newRequiresEmissionTest} 
                      onChange={e => setNewRequiresEmissionTest(e.target.checked)} 
                    />
                    Requires Emission Test
                  </label>
                </div>

                {newRequiresEmissionTest ? (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.8rem' }}>Expiration Date</label>
                        <input 
                          type="date" 
                          className="form-input" 
                          value={newEmissionTestExpiry} 
                          onChange={e => setNewEmissionTestExpiry(e.target.value)} 
                        />
                      </div>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.8rem' }}>Certificate / Report Image</label>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <input 
                            type="text" 
                            className="form-input" 
                            value={newEmissionTestImageUrl} 
                            onChange={e => setNewEmissionTestImageUrl(e.target.value)} 
                            placeholder="Image URL or choose file →" 
                            style={{ flex: 1 }}
                          />
                          <label className="btn" style={{ background: 'rgba(59, 130, 246, 0.2)', color: 'var(--primary)', cursor: 'pointer', padding: '0.4rem 0.6rem' }} title="Upload photo">
                            <Upload size={14} />
                            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageFile(e, setNewEmissionTestImageUrl)} />
                          </label>
                        </div>
                      </div>
                    </div>
                    <div style={{ marginTop: '0.5rem' }}>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={newEmissionTestNotes} 
                        onChange={e => setNewEmissionTestNotes(e.target.value)} 
                        placeholder="Emission test notes (e.g. DriveGreen / Laugfs Eco Sri test center, report #)" 
                      />
                    </div>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Emission test is marked as not required for this vehicle (e.g., Electric vehicle or exempt).
                  </p>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button 
                type="button" 
                onClick={() => setShowAddVehicle(false)}
                className="btn" 
                style={{ background: 'transparent', border: '1px solid var(--surface-border)' }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">Save Vehicle</button>
            </div>
          </form>
        </div>
      )}

      {/* Prominent Unified Renewal & Repair Reminders Banner */}
      {activeReminders.length > 0 && (
        <div className="glass-panel animate-fade-in" style={{
          marginBottom: '2rem',
          background: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          borderRadius: '16px'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '1rem',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <AlertTriangle size={24} color="#f59e0b" />
              <h3 style={{ margin: 0, color: '#f59e0b', fontSize: '1.25rem' }}>
                Upcoming Deadlines & Repair Reminders ({activeReminders.length})
              </h3>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            {activeReminders.map(rem => (
              <div key={rem.id} style={{
                background: 'var(--surface-color)',
                border: `1px solid ${rem.status.border}`,
                borderRadius: '12px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.75rem'
              }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontWeight: '600', fontSize: '1rem' }}>
                      <span>{rem.icon} {rem.title}</span>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 'normal' }}>
                        {rem.vehicleName} ({rem.vehicleModel})
                      </div>
                    </div>
                    <span style={{
                      fontSize: '0.75rem',
                      padding: '0.2rem 0.5rem',
                      borderRadius: '6px',
                      background: rem.status.bg,
                      color: rem.status.color,
                      fontWeight: '600',
                      whiteSpace: 'nowrap'
                    }}>
                      {rem.status.label}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Due Date: <strong style={{ color: 'var(--text-primary)' }}>{rem.expiryDate}</strong>
                  </div>

                  {rem.notes && (
                    <div style={{
                      fontSize: '0.82rem',
                      background: 'rgba(255, 255, 255, 0.04)',
                      padding: '0.45rem 0.65rem',
                      borderRadius: '6px',
                      color: 'var(--text-primary)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.4rem',
                      marginBottom: '0.5rem'
                    }}>
                      <StickyNote size={14} style={{ flexShrink: 0, marginTop: '2px', color: rem.status.color }} />
                      <span style={{ whiteSpace: 'pre-wrap' }}>{rem.notes}</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                  {rem.type === 'repair' ? (
                    <AddToCalendarButton 
                      event={createEventFromRepair(rem.repair, rem.vehicle)} 
                      size="small" 
                    />
                  ) : (
                    <AddToCalendarButton 
                      event={createEventFromDeadline(rem.vehicle, rem.type)} 
                      size="small" 
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVehicleId(rem.vehicleId);
                      setIsEditingVehicle(false);
                    }}
                    className="btn"
                    style={{
                      padding: '0.35rem 0.75rem',
                      fontSize: '0.8rem',
                      background: 'rgba(59, 130, 246, 0.2)',
                      color: 'var(--primary)'
                    }}
                  >
                    View Vehicle →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(59, 130, 246, 0.2)', borderRadius: '12px' }}>
            <DollarSign size={24} color="var(--primary)" />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>Total Fuel Cost</p>
            <h3 style={{ margin: 0 }}>${totalCost.toFixed(2)}</h3>
          </div>
        </div>
        
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(168, 85, 247, 0.2)', borderRadius: '12px' }}>
            <Activity size={24} color="#a855f7" />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>Avg Economy</p>
            <h3 style={{ margin: 0 }}>
              {chartData.reduce((sum, d) => sum + d.distanceDriven, 0) > 0 && chartData.reduce((sum, d) => sum + d.validLitersForKml, 0) > 0
                ? (chartData.reduce((sum, d) => sum + d.distanceDriven, 0) / chartData.reduce((sum, d) => sum + d.validLitersForKml, 0)).toFixed(2)
                : '0.00'} Km/L
            </h3>
          </div>
        </div>

        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
            <TrendingUp size={24} color="var(--accent)" />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>Total Fuel (Liters)</p>
            <h3 style={{ margin: 0 }}>{totalLiters.toFixed(2)} L</h3>
          </div>
        </div>
      </div>

      {/* SELECTED VEHICLE: COMPLIANCE DEADLINES & REPAIRS */}
      {selectedVehicle && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginBottom: '2rem' }}>
          {/* Section 1: Compliance Deadlines (Revenue, Insurance, Emission) */}
          <div className="glass-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={22} color="var(--primary)" />
                Compliance Deadlines & Documents: {selectedVehicle.name} ({selectedVehicle.model})
              </h3>

              {!isEditingVehicle ? (
                <button 
                  type="button" 
                  onClick={() => startEditVehicle(selectedVehicle)}
                  className="btn btn-primary"
                  style={{ padding: '0.45rem 1rem', fontSize: '0.875rem' }}
                >
                  <Edit3 size={15} /> Edit Deadlines & Documents
                </button>
              ) : (
                <button 
                  type="button" 
                  onClick={() => setIsEditingVehicle(false)}
                  className="btn"
                  style={{ padding: '0.45rem 1rem', fontSize: '0.875rem', background: 'transparent', border: '1px solid var(--surface-border)' }}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {!isEditingVehicle ? (
              /* Display 3 Compliance Cards */
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.25rem' }}>
                {/* 1. Revenue Licence */}
                {(() => {
                  const st = getDeadlineStatus(selectedVehicle.revenueLicenseExpiry);
                  return (
                    <div style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--surface-border)',
                      borderRadius: '12px',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '1rem'
                    }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <span style={{ fontWeight: '600', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <CalendarIcon size={16} /> Revenue Licence
                          </span>
                          <span style={{
                            fontSize: '0.75rem',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '6px',
                            background: st.bg,
                            color: st.color,
                            fontWeight: '600'
                          }}>
                            {st.shortLabel}
                          </span>
                        </div>

                        <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                          Expires: <strong style={{ color: 'var(--text-primary)' }}>{selectedVehicle.revenueLicenseExpiry || 'Not set'}</strong>
                        </div>

                        {selectedVehicle.revenueLicenseNotes && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.5rem', borderRadius: '6px' }}>
                            {selectedVehicle.revenueLicenseNotes}
                          </div>
                        )}

                        {selectedVehicle.revenueLicenseImageUrl && (
                          <div 
                            onClick={() => openImageLightbox(selectedVehicle.revenueLicenseImageUrl, 'Revenue Licence Photo')}
                            style={{ 
                              cursor: 'pointer', 
                              height: '110px', 
                              borderRadius: '8px', 
                              overflow: 'hidden', 
                              background: '#000',
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center',
                              marginBottom: '0.75rem'
                            }}
                            title="Click to view full photo"
                          >
                            <img src={selectedVehicle.revenueLicenseImageUrl} alt="Revenue Licence" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        {selectedVehicle.revenueLicenseExpiry && (
                          <AddToCalendarButton vehicle={selectedVehicle} deadlineType="revenue" size="small" />
                        )}
                        {selectedVehicle.revenueLicenseImageUrl && (
                          <button 
                            type="button" 
                            onClick={() => openImageLightbox(selectedVehicle.revenueLicenseImageUrl, 'Revenue Licence Photo')}
                            className="btn" 
                            style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', background: 'rgba(255,255,255,0.05)' }}
                          >
                            <ImageIcon size={14} /> Full Image
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* 2. Insurance */}
                {(() => {
                  const st = getDeadlineStatus(selectedVehicle.insuranceExpiry);
                  return (
                    <div style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--surface-border)',
                      borderRadius: '12px',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '1rem'
                    }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <span style={{ fontWeight: '600', color: '#3b82f6', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Shield size={16} /> Vehicle Insurance
                          </span>
                          <span style={{
                            fontSize: '0.75rem',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '6px',
                            background: st.bg,
                            color: st.color,
                            fontWeight: '600'
                          }}>
                            {st.shortLabel}
                          </span>
                        </div>

                        <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                          Expires: <strong style={{ color: 'var(--text-primary)' }}>{selectedVehicle.insuranceExpiry || 'Not set'}</strong>
                        </div>

                        {selectedVehicle.insuranceNotes && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.5rem', borderRadius: '6px' }}>
                            {selectedVehicle.insuranceNotes}
                          </div>
                        )}

                        {selectedVehicle.insuranceImageUrl && (
                          <div 
                            onClick={() => openImageLightbox(selectedVehicle.insuranceImageUrl, 'Insurance Card Photo')}
                            style={{ 
                              cursor: 'pointer', 
                              height: '110px', 
                              borderRadius: '8px', 
                              overflow: 'hidden', 
                              background: '#000',
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center',
                              marginBottom: '0.75rem'
                            }}
                            title="Click to view full photo"
                          >
                            <img src={selectedVehicle.insuranceImageUrl} alt="Insurance Card" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        {selectedVehicle.insuranceExpiry && (
                          <AddToCalendarButton vehicle={selectedVehicle} deadlineType="insurance" size="small" />
                        )}
                        {selectedVehicle.insuranceImageUrl && (
                          <button 
                            type="button" 
                            onClick={() => openImageLightbox(selectedVehicle.insuranceImageUrl, 'Insurance Card Photo')}
                            className="btn" 
                            style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', background: 'rgba(255,255,255,0.05)' }}
                          >
                            <ImageIcon size={14} /> Full Image
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* 3. Emission Test */}
                {(() => {
                  const isReq = selectedVehicle.requiresEmissionTest !== false;
                  const st = getDeadlineStatus(selectedVehicle.emissionTestExpiry, true, isReq);
                  return (
                    <div style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--surface-border)',
                      borderRadius: '12px',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '1rem'
                    }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <span style={{ fontWeight: '600', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Leaf size={16} /> Emission Test
                          </span>
                          <span style={{
                            fontSize: '0.75rem',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '6px',
                            background: st.bg,
                            color: st.color,
                            fontWeight: '600'
                          }}>
                            {st.shortLabel}
                          </span>
                        </div>

                        {!isReq ? (
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.5rem 0' }}>
                            Exempt: This vehicle does not require emission test reports (e.g. Electric vehicle).
                          </p>
                        ) : (
                          <>
                            <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                              Expires: <strong style={{ color: 'var(--text-primary)' }}>{selectedVehicle.emissionTestExpiry || 'Not set'}</strong>
                            </div>

                            {selectedVehicle.emissionTestNotes && (
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.5rem', borderRadius: '6px' }}>
                                {selectedVehicle.emissionTestNotes}
                              </div>
                            )}

                            {selectedVehicle.emissionTestImageUrl && (
                              <div 
                                onClick={() => openImageLightbox(selectedVehicle.emissionTestImageUrl, 'Emission Certificate Photo')}
                                style={{ 
                                  cursor: 'pointer', 
                                  height: '110px', 
                                  borderRadius: '8px', 
                                  overflow: 'hidden', 
                                  background: '#000',
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  justifyContent: 'center',
                                  marginBottom: '0.75rem'
                                }}
                                title="Click to view full photo"
                              >
                                <img src={selectedVehicle.emissionTestImageUrl} alt="Emission Certificate" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {isReq && (
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                          {selectedVehicle.emissionTestExpiry && (
                            <AddToCalendarButton vehicle={selectedVehicle} deadlineType="emission" size="small" />
                          )}
                          {selectedVehicle.emissionTestImageUrl && (
                            <button 
                              type="button" 
                              onClick={() => openImageLightbox(selectedVehicle.emissionTestImageUrl, 'Emission Certificate Photo')}
                              className="btn" 
                              style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', background: 'rgba(255,255,255,0.05)' }}
                            >
                              <ImageIcon size={14} /> Full Image
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              /* Edit Vehicle & Compliance Deadlines Form */
              <form onSubmit={handleUpdateVehicle} className="animate-fade-in">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <label className="form-label">Vehicle Name</label>
                    <input type="text" className="form-input" value={editVehicleName} onChange={e => setEditVehicleName(e.target.value)} required />
                  </div>
                  <div>
                    <label className="form-label">Model/Year</label>
                    <input type="text" className="form-input" value={editVehicleModel} onChange={e => setEditVehicleModel(e.target.value)} required />
                  </div>
                  <div>
                    <label className="form-label">Fuel Pass QR URL</label>
                    <input type="url" className="form-input" value={editVehicleQrUrl} onChange={e => setEditVehicleQrUrl(e.target.value)} placeholder="https://..." />
                  </div>
                </div>

                {/* 1. Revenue Licence Edit */}
                <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: '10px', marginBottom: '1rem' }}>
                  <h4 style={{ margin: '0 0 0.75rem 0', color: '#f59e0b' }}>🚗 Revenue Licence</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '0.5rem' }}>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.8rem' }}>Expiry Date</label>
                      <input type="date" className="form-input" value={editRevenueLicenseExpiry} onChange={e => setEditRevenueLicenseExpiry(e.target.value)} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.8rem' }}>Licence Photo / Image</label>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <input type="text" className="form-input" value={editRevenueLicenseImageUrl} onChange={e => setEditRevenueLicenseImageUrl(e.target.value)} placeholder="Image URL or choose file →" style={{ flex: 1 }} />
                        <label className="btn" style={{ background: 'rgba(59, 130, 246, 0.2)', color: 'var(--primary)', cursor: 'pointer', padding: '0.4rem 0.6rem' }}>
                          <Upload size={14} />
                          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageFile(e, setEditRevenueLicenseImageUrl)} />
                        </label>
                      </div>
                    </div>
                  </div>
                  <input type="text" className="form-input" value={editRevenueLicenseNotes} onChange={e => setEditRevenueLicenseNotes(e.target.value)} placeholder="Revenue Licence renewal notes" />
                </div>

                {/* 2. Insurance Edit */}
                <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: '10px', marginBottom: '1rem' }}>
                  <h4 style={{ margin: '0 0 0.75rem 0', color: '#3b82f6' }}>🛡️ Vehicle Insurance</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '0.5rem' }}>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.8rem' }}>Expiry Date</label>
                      <input type="date" className="form-input" value={editInsuranceExpiry} onChange={e => setEditInsuranceExpiry(e.target.value)} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.8rem' }}>Insurance Card Photo</label>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <input type="text" className="form-input" value={editInsuranceImageUrl} onChange={e => setEditInsuranceImageUrl(e.target.value)} placeholder="Image URL or choose file →" style={{ flex: 1 }} />
                        <label className="btn" style={{ background: 'rgba(59, 130, 246, 0.2)', color: 'var(--primary)', cursor: 'pointer', padding: '0.4rem 0.6rem' }}>
                          <Upload size={14} />
                          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageFile(e, setEditInsuranceImageUrl)} />
                        </label>
                      </div>
                    </div>
                  </div>
                  <input type="text" className="form-input" value={editInsuranceNotes} onChange={e => setEditInsuranceNotes(e.target.value)} placeholder="Insurance notes (e.g. Ceylinco VIP, policy number, agent contact)" />
                </div>

                {/* 3. Emission Test Edit */}
                <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: '10px', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <h4 style={{ margin: 0, color: '#10b981' }}>🌿 Emission Test</h4>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                      <input type="checkbox" checked={editRequiresEmissionTest} onChange={e => setEditRequiresEmissionTest(e.target.checked)} />
                      Requires Emission Test
                    </label>
                  </div>
                  {editRequiresEmissionTest && (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '0.5rem' }}>
                        <div>
                          <label className="form-label" style={{ fontSize: '0.8rem' }}>Expiry Date</label>
                          <input type="date" className="form-input" value={editEmissionTestExpiry} onChange={e => setEditEmissionTestExpiry(e.target.value)} />
                        </div>
                        <div>
                          <label className="form-label" style={{ fontSize: '0.8rem' }}>Certificate Image</label>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <input type="text" className="form-input" value={editEmissionTestImageUrl} onChange={e => setEditEmissionTestImageUrl(e.target.value)} placeholder="Image URL or choose file →" style={{ flex: 1 }} />
                            <label className="btn" style={{ background: 'rgba(59, 130, 246, 0.2)', color: 'var(--primary)', cursor: 'pointer', padding: '0.4rem 0.6rem' }}>
                              <Upload size={14} />
                              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageFile(e, setEditEmissionTestImageUrl)} />
                            </label>
                          </div>
                        </div>
                      </div>
                      <input type="text" className="form-input" value={editEmissionTestNotes} onChange={e => setEditEmissionTestNotes(e.target.value)} placeholder="Emission test center / notes" />
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setIsEditingVehicle(false)} disabled={savingVehicle} className="btn" style={{ background: 'transparent', border: '1px solid var(--surface-border)' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={savingVehicle} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Check size={16} /> {savingVehicle ? 'Saving...' : 'Save All Deadlines & Details'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Section 2: Repairs & Maintenance Reminders */}
          <div className="glass-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Wrench size={22} color="#ec4899" />
                  Repairs & Maintenance Reminders
                </h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Keep track of parts to replace, oil changes, service jobs, and pending repairs.
                </p>
              </div>

              <button 
                type="button" 
                onClick={() => setShowAddRepair(!showAddRepair)}
                className="btn btn-primary"
                style={{ padding: '0.45rem 1rem', fontSize: '0.875rem' }}
              >
                {showAddRepair ? 'Cancel' : '+ Add Repair Reminder'}
              </button>
            </div>

            {/* Add Repair Form */}
            {showAddRepair && (
              <form onSubmit={handleAddRepair} className="animate-fade-in" style={{ 
                background: 'rgba(255, 255, 255, 0.02)', 
                padding: '1.25rem', 
                borderRadius: '12px', 
                border: '1px solid var(--surface-border)', 
                marginBottom: '1.5rem' 
              }}>
                <h4 style={{ margin: '0 0 1rem 0' }}>New Repair Reminder for {selectedVehicle.name}</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Repair / Maintenance Task *</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Replace front brake pads, Transmission oil change" 
                      value={repairTitle} 
                      onChange={e => setRepairTitle(e.target.value)} 
                      required 
                    />
                  </div>
                  <div>
                    <label className="form-label">Target Due Date (Optional)</label>
                    <input 
                      type="date" 
                      className="form-input" 
                      value={repairDueDate} 
                      onChange={e => setRepairDueDate(e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="form-label">Target Due Mileage (km)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      placeholder="e.g. 65000" 
                      value={repairDueMileage} 
                      onChange={e => setRepairDueMileage(e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="form-label">Priority</label>
                    <select className="form-input" value={repairPriority} onChange={e => setRepairPriority(e.target.value)}>
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High / Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Estimated Cost ($)</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      className="form-input" 
                      placeholder="e.g. 150" 
                      value={repairEstimatedCost} 
                      onChange={e => setRepairEstimatedCost(e.target.value)} 
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label className="form-label">Notes / Parts Info / Workshop</label>
                  <textarea 
                    className="form-input" 
                    rows={2} 
                    placeholder="e.g. Bought OEM brake pads, go to Auto Miraj or Saman Auto..." 
                    value={repairNotes} 
                    onChange={e => setRepairNotes(e.target.value)} 
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowAddRepair(false)} className="btn" style={{ background: 'transparent', border: '1px solid var(--surface-border)' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={savingRepair} className="btn btn-primary">
                    {savingRepair ? 'Saving...' : 'Add Repair Reminder'}
                  </button>
                </div>
              </form>
            )}

            {/* Pending Repairs List */}
            {pendingRepairs.length === 0 ? (
              <p style={{ margin: '1rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                No pending repairs or maintenance tasks recorded for this vehicle.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                {pendingRepairs.map(rep => {
                  const repStatus = getRepairStatus(rep.dueDate);
                  const isHigh = rep.priority === 'high';
                  const isMedium = rep.priority === 'medium';

                  return (
                    <div key={rep.id} style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--surface-border)',
                      borderRadius: '10px',
                      padding: '1rem',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      flexWrap: 'wrap'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: 1, minWidth: '240px' }}>
                        <button 
                          type="button" 
                          onClick={() => handleToggleRepair(rep)}
                          className="btn" 
                          style={{ padding: '0.2rem', background: 'transparent', color: 'var(--text-secondary)' }}
                          title="Mark as Completed"
                        >
                          <Circle size={20} />
                        </button>
                        <div>
                          <div style={{ fontWeight: '600', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span>{rep.title}</span>
                            <span style={{
                              fontSize: '0.7rem',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '4px',
                              fontWeight: '600',
                              background: isHigh ? 'rgba(239, 68, 68, 0.2)' : isMedium ? 'rgba(245, 158, 11, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                              color: isHigh ? '#ef4444' : isMedium ? '#f59e0b' : '#3b82f6',
                              textTransform: 'uppercase'
                            }}>
                              {rep.priority}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                            {rep.dueDate && (
                              <span style={{ color: repStatus?.color || 'var(--text-secondary)', fontWeight: repStatus?.isOverdue ? '600' : 'normal' }}>
                                Due: {rep.dueDate} ({repStatus?.label})
                              </span>
                            )}
                            {rep.dueMileage && (
                              <span>Target: <strong>{rep.dueMileage.toLocaleString()} km</strong></span>
                            )}
                            {rep.estimatedCost && (
                              <span>Cost: <strong>${rep.estimatedCost.toFixed(2)}</strong></span>
                            )}
                          </div>

                          {rep.notes && (
                            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.82rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                              {rep.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {rep.dueDate && (
                          <AddToCalendarButton 
                            event={createEventFromRepair(rep, selectedVehicle)} 
                            size="small" 
                          />
                        )}
                        <button 
                          type="button" 
                          onClick={() => handleDeleteRepair(rep.id)}
                          className="btn" 
                          style={{ padding: '0.35rem 0.5rem', background: 'transparent', color: 'var(--danger)' }}
                          title="Delete Repair Reminder"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Completed Repairs History */}
            {completedRepairs.length > 0 && (
              <details style={{ marginTop: '1rem', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem' }}>
                <summary style={{ cursor: 'pointer', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
                  Completed Repairs ({completedRepairs.length})
                </summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.75rem' }}>
                  {completedRepairs.map(rep => (
                    <div key={rep.id} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      padding: '0.5rem 0.75rem', 
                      borderRadius: '6px', 
                      background: 'rgba(255, 255, 255, 0.02)',
                      fontSize: '0.85rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button 
                          type="button" 
                          onClick={() => handleToggleRepair(rep)}
                          className="btn" 
                          style={{ padding: '0.1rem', background: 'transparent', color: 'var(--accent)' }}
                          title="Mark as Incomplete"
                        >
                          <CheckCircle2 size={18} />
                        </button>
                        <span style={{ textDecoration: 'line-through', color: 'var(--text-secondary)' }}>
                          {rep.title}
                        </span>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => handleDeleteRepair(rep.id)}
                        className="btn" 
                        style={{ padding: '0.2rem', background: 'transparent', color: 'var(--danger)' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        </div>
      )}

      {/* OVERVIEW WHEN 'ALL VEHICLES' SELECTED */}
      {selectedVehicleId === 'all' && vehicles.length > 0 && (
        <div className="glass-panel" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={22} color="var(--primary)" />
                Vehicle Compliance & Reminders Overview
              </h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Track Revenue, Insurance, Emission, and Repairs across all family vehicles
              </p>
            </div>

            <AddToCalendarButton 
              vehicles={vehicles} 
              label="Export All Reminders (.ics)" 
              size="small" 
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
            {vehicles.map(v => {
              const revSt = getDeadlineStatus(v.revenueLicenseExpiry);
              const insSt = getDeadlineStatus(v.insuranceExpiry);
              const isEmissionReq = v.requiresEmissionTest !== false;
              const emSt = getDeadlineStatus(v.emissionTestExpiry, true, isEmissionReq);
              const vPendingRepairs = repairs.filter(r => r.vehicleId === v.id && !r.isCompleted);

              return (
                <div key={v.id} style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: '12px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.75rem'
                }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <span style={{ fontWeight: '600', fontSize: '1.05rem' }}>{v.name} ({v.model})</span>
                      {vPendingRepairs.length > 0 && (
                        <span style={{
                          fontSize: '0.7rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          background: 'rgba(236, 72, 153, 0.2)',
                          color: '#ec4899',
                          fontWeight: '600'
                        }}>
                          {vPendingRepairs.length} Repair(s)
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div>🚗 Revenue: <strong style={{ color: revSt.color }}>{v.revenueLicenseExpiry || 'Not set'} ({revSt.shortLabel})</strong></div>
                      <div>🛡️ Insurance: <strong style={{ color: insSt.color }}>{v.insuranceExpiry || 'Not set'} ({insSt.shortLabel})</strong></div>
                      <div>🌿 Emission: <strong style={{ color: emSt.color }}>{isEmissionReq ? (v.emissionTestExpiry || 'Not set') : 'Exempt'} ({emSt.shortLabel})</strong></div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVehicleId(v.id);
                        setIsEditingVehicle(false);
                      }}
                      className="btn"
                      style={{
                        padding: '0.35rem 0.75rem',
                        fontSize: '0.8rem',
                        background: 'rgba(59, 130, 246, 0.15)',
                        color: 'var(--primary)'
                      }}
                    >
                      Manage Vehicle →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* View Switcher: Analytics vs Schedule & Reminders Calendar */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        marginBottom: '1.5rem', 
        flexWrap: 'wrap', 
        gap: '1rem',
        borderBottom: '1px solid var(--surface-border)',
        paddingBottom: '1rem'
      }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setDashboardTab('analytics')}
            className={`btn ${dashboardTab === 'analytics' ? 'btn-primary' : ''}`}
            style={{ 
              padding: '0.5rem 1rem', 
              fontSize: '0.9rem',
              background: dashboardTab === 'analytics' ? 'var(--primary)' : 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--surface-border)'
            }}
          >
            <BarChart3 size={16} /> Analytics & Fuel Trends
          </button>

          <button
            type="button"
            onClick={() => setDashboardTab('calendar')}
            className={`btn ${dashboardTab === 'calendar' ? 'btn-primary' : ''}`}
            style={{ 
              padding: '0.5rem 1rem', 
              fontSize: '0.9rem',
              background: dashboardTab === 'calendar' ? 'var(--primary)' : 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--surface-border)'
            }}
          >
            <CalendarIcon size={16} /> Deadlines & Repairs Calendar
          </button>
        </div>
      </div>

      {/* Tab 1: Interactive Monthly Calendar */}
      {dashboardTab === 'calendar' && (
        <RenewalCalendar 
          vehicles={vehicles} 
          bills={bills} 
          repairs={repairs}
          onSelectVehicle={(vId) => {
            setSelectedVehicleId(vId);
            setIsEditingVehicle(false);
          }}
          onToggleRepair={handleToggleRepair}
        />
      )}

      {/* Tab 2: Monthly Cost & Economy Charts */}
      {dashboardTab === 'analytics' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
          <div className="glass-panel">
            <h3 style={{ marginBottom: '1.5rem' }}>Monthly Cost Overview</h3>
            {chartData.length > 0 ? (
              <div style={{ height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--text-secondary)" />
                    <YAxis stroke="var(--text-secondary)" />
                    <Tooltip 
                      contentStyle={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', borderRadius: '8px' }}
                      itemStyle={{ color: 'var(--text-primary)' }}
                    />
                    <Bar dataKey="cost" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Cost ($)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                No bill data available yet. Add a bill to see charts!
              </div>
            )}
          </div>

          <div className="glass-panel">
            <h3 style={{ marginBottom: '1.5rem' }}>Fuel Economy (Km/L)</h3>
            {chartData.length > 0 ? (
              <div style={{ height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--text-secondary)" />
                    <YAxis stroke="var(--text-secondary)" />
                    <Tooltip 
                      contentStyle={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', borderRadius: '8px' }}
                      itemStyle={{ color: 'var(--text-primary)' }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="kml" stroke="#a855f7" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Km/L" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                No bill data available yet. Add multiple bills to calculate economy!
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Image Lightbox Modal */}
      {previewImageUrl && (
        <div 
          onClick={() => setPreviewImageUrl(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              maxWidth: '90vw', 
              maxHeight: '85vh', 
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            <div style={{ 
              width: '100%', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              marginBottom: '0.75rem',
              color: 'white'
            }}>
              <span style={{ fontWeight: '500' }}>{previewImageTitle}</span>
              <button 
                type="button" 
                onClick={() => setPreviewImageUrl(null)}
                className="btn"
                style={{ 
                  background: 'rgba(255, 255, 255, 0.1)', 
                  color: 'white', 
                  borderRadius: '50%', 
                  width: '36px', 
                  height: '36px', 
                  padding: 0 
                }}
              >
                <X size={20} />
              </button>
            </div>

            <img 
              src={previewImageUrl} 
              alt="Document Preview" 
              style={{ 
                maxWidth: '100%', 
                maxHeight: '75vh', 
                objectFit: 'contain', 
                borderRadius: '12px',
                border: '1px solid var(--surface-border)',
                boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
              }} 
            />
          </div>
        </div>
      )}
    </div>
  );
}
