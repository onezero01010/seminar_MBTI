import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { LoadingPage } from "./pages/LoadingPage";
import { QuestionPage } from "./pages/QuestionPage";
import { ResultPage } from "./pages/ResultPage";
import { SituationPage } from "./pages/SituationPage";
import { TypeDetailPage } from "./pages/TypeDetailPage";
import { TypesPage } from "./pages/TypesPage";
import { WallpaperPage } from "./pages/WallpaperPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="situation" element={<SituationPage />} />
        <Route path="q/:questionNumber" element={<QuestionPage />} />
        <Route path="loading" element={<LoadingPage />} />
        <Route path="result/:typeCode" element={<ResultPage />} />
        <Route path="types" element={<TypesPage />} />
        <Route path="types/:slug" element={<TypeDetailPage />} />
        <Route path="wallpaper" element={<WallpaperPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
