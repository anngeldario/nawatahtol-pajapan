import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProgressProvider } from './context/ProgressContext';
import { AlfabetoPage } from './pages/AlfabetoPage';
import { CuerpoFamiliaPage } from './pages/CuerpoFamiliaPage';
import { HomePage } from './pages/HomePage';
import { JuegosPage } from './pages/JuegosPage';
import { LaboratorioPage } from './pages/LaboratorioPage';
import { SimuladorPage } from './pages/SimuladorPage';
import { EditorialPreviewPage } from './previews/editorial/EditorialPreviewPage';
import { ImprentaPreviewPage } from './previews/imprenta/ImprentaPreviewPage';
import { PulidoPreviewPage } from './previews/pulido/PulidoPreviewPage';

export function App() {
  return (
    <ProgressProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/preview-editorial" element={<EditorialPreviewPage />} />
          <Route path="/preview-imprenta" element={<ImprentaPreviewPage />} />
          <Route path="/preview-pulido" element={<PulidoPreviewPage />} />
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/alfabeto" element={<AlfabetoPage />} />
            <Route path="/cuerpo-familia" element={<CuerpoFamiliaPage />} />
            <Route path="/laboratorio" element={<LaboratorioPage />} />
            <Route path="/juegos" element={<JuegosPage />} />
            <Route path="/simulador" element={<SimuladorPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProgressProvider>
  );
}

export default App;
