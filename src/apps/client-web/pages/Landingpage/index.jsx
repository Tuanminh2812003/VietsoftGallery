import LayoutLandingpage from './components/LayoutLandingpage';
import banner from '@/assets/images/banner.jpg';
import "@/assets/css/base.css";
import { useEffect } from "react";
import About from './components/about';


function LandingPage(){
    useEffect(() => {
        document.body.classList.add("landing-mode");
        return () => document.body.classList.remove("editor-mode");
    }, []);
    return(
        <LayoutLandingpage>
            <img src={banner} alt="banner" className="h-[calc(100vh-6.4rem)] w-full object-cover" />
            <About/>
        </LayoutLandingpage>
    );
}
export default LandingPage;
