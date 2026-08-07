import { onValue, ref, set } from "firebase/database";
import { useEffect, useState } from "react";
import { database } from "../firebase.js";

export function useMotorControl(uid: string | null) {
  const [motorState, setMotorState] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!uid) {
      setLoading(false);
      return;
    }

    const motorRef = ref(database, `/users/${uid}/Controls/motorState`);
    const unsubscribe = onValue(motorRef, (snapshot) => {
      const val = snapshot.val();
      setMotorState(val === true || val === "true" || val === 1);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [uid]);

  async function toggleMotor() {
    if (!uid || updating) return;
    setUpdating(true);
    try {
      const motorRef = ref(database, `/users/${uid}/Controls/motorState`);
      await set(motorRef, !motorState);
    } finally {
      setUpdating(false);
    }
  }

  return { motorState, loading, updating, toggleMotor };
}
