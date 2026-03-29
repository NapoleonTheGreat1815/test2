import { Routes, Route } from "react-router-dom";

import Reacts from "./pages/rects";

function App() {
	return (
		<Routes>
			<Route path="/" element={<Reacts />} />
		</Routes>
	);
}

export default App;
