import {Navigate,Route,Routes} from "react-router-dom";
import AppShell from "./components/AppShell";
import HomePage from "./pages/HomePage";
import DiscoverPage from "./pages/DiscoverPage";
import RankPage from "./pages/RankPage";
import SearchPage from "./pages/SearchPage";
import MyTagsPage from "./pages/MyTagsPage";
import VideoDetailPage from "./pages/VideoDetailPage";
import PlayerPage from "./pages/PlayerPage";
export default function App(){return <Routes><Route element={<AppShell/>}>
  <Route index element={<HomePage/>}/><Route path="discover" element={<DiscoverPage/>}/>
  <Route path="ranking" element={<RankPage/>}/><Route path="search" element={<SearchPage/>}/><Route path="my-tags" element={<MyTagsPage/>}/>
  <Route path="video/:id" element={<VideoDetailPage/>}/><Route path="watch/:id/:episode" element={<PlayerPage/>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
</Route></Routes>;}