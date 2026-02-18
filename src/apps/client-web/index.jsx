
import { Outlet } from "react-router-dom";
import "./index.css";
import Header from "./pages/Landingpage/components/header";

function ClientLayout(){
    return(
        <>
            <main>
                <Header/>
                <Outlet />
            </main>
        </>
    );
}

export default ClientLayout;