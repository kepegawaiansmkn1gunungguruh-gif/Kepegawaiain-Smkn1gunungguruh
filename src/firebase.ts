import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  onSnapshot, 
  deleteDoc, 
  updateDoc,
  doc, 
  serverTimestamp, 
  orderBy,
  Timestamp 
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google:", error);
    throw error;
  }
};

export const signOutUser = () => auth.signOut();

export const getTeachers = (onUpdate: (teachers: any[]) => void) => {
  const q = query(collection(db, 'teachers'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const teachers = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    onUpdate(teachers);
  });
};

export const addTeacherToCloud = async (teacher: any) => {
  if (!auth.currentUser) throw new Error("Must be logged in");
  
  return addDoc(collection(db, 'teachers'), {
    ...teacher,
    authorId: auth.currentUser.uid,
    createdAt: serverTimestamp()
  });
};

export const deleteTeacherFromCloud = async (id: string) => {
  return deleteDoc(doc(db, 'teachers', id));
};

export const updateTeacherInCloud = async (id: string, teacher: any) => {
  const teacherRef = doc(db, 'teachers', id);
  return updateDoc(teacherRef, {
    ...teacher,
    updatedAt: serverTimestamp()
  });
};

export const getStaff = (onUpdate: (staff: any[]) => void) => {
  const q = query(collection(db, 'staff'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const staff = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    onUpdate(staff);
  });
};

export const addStaffToCloud = async (staff: any) => {
  if (!auth.currentUser) throw new Error("Must be logged in");
  
  return addDoc(collection(db, 'staff'), {
    ...staff,
    authorId: auth.currentUser.uid,
    createdAt: serverTimestamp()
  });
};

export const deleteStaffFromCloud = async (id: string) => {
  return deleteDoc(doc(db, 'staff', id));
};

export const updateStaffInCloud = async (id: string, staff: any) => {
  const staffRef = doc(db, 'staff', id);
  return updateDoc(staffRef, {
    ...staff,
    updatedAt: serverTimestamp()
  });
};

export const getSchedules = (onUpdate: (schedules: any[]) => void) => {
  const q = query(collection(db, 'schedules'), orderBy('day', 'asc'), orderBy('period', 'asc'));
  return onSnapshot(q, (snapshot) => {
    const schedules = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    onUpdate(schedules);
  });
};

export const addScheduleToCloud = async (schedule: any) => {
  if (!auth.currentUser) throw new Error("Must be logged in");
  
  return addDoc(collection(db, 'schedules'), {
    ...schedule,
    authorId: auth.currentUser.uid,
    createdAt: serverTimestamp()
  });
};

export const deleteScheduleFromCloud = async (id: string) => {
  return deleteDoc(doc(db, 'schedules', id));
};
