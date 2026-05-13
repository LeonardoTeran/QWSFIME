import { useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const useLists = () => {
  const [departmentsList, setDepartmentsList] = useState([]);
  const [processesList, setProcessesList] = useState([]);
  const [loadingLists, setLoadingLists] = useState(true);

  useEffect(() => {
    const fetchLists = async () => {
      try {
        const [deptsRes, procsRes] = await Promise.all([
          axios.get(`${API}/departments`),
          axios.get(`${API}/processes`)
        ]);
        setDepartmentsList(deptsRes.data);
        setProcessesList(procsRes.data);
      } catch (error) {
        console.error('Error al cargar listas:', error);
      } finally {
        setLoadingLists(false);
      }
    };

    fetchLists();
  }, []);

  return { departmentsList, processesList, loadingLists };
};

export default useLists;
