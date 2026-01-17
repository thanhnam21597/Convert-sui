import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./Page/Home";
import Convert from "./Page/Convert";
import History from "./Page/History";
import Layout from './Components/Layout'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} /> 
          <Route path="/convert" element={<Convert />} />
          <Route path="/history" element={<History />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
  
} 

export default App
