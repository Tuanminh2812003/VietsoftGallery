import { Link } from "react-router-dom";

function Home(){
    return(
        <>
            <div>This is homepage</div>
            <div>
                <Link to="/landing-page">Go to Landing Page</Link>
            </div>
            <div>
                <Link to="/admin">Go to Admin</Link>
            </div>
            <div>
                <Link to="/component-page">Component Page</Link>
            </div>
        </>
    );
}

export default Home;