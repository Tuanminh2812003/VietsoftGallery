import { useState, useEffect } from "react";
import LayoutLandingpage from "./LayoutLandingpage";
import { getExhibitionByUserId } from "@/api/exhibitionApi";
import ExhibitionBox from "./exhibitionBox";
import { Link } from "react-router-dom";

function Profile() {
  const [myExhibitions, setMyExhibitions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getExhibitionByUserId();
        const exhibitionsList = data;
        setMyExhibitions(exhibitionsList);
      } catch (err) {
        console.error("Lỗi khi tải danh sách exhibition:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <LayoutLandingpage>
        <div className="bg-gray-100 h-[5.2rem]">
          <div className="container_base ">
            <div className="flex items-center h-[5.2rem]">
              <h1 className="text-[1.6rem] uppercase">Danh sách phòng của tôi</h1>
            </div>
          </div>
        </div>
        <div className="container_base mt-8">
          <div className="text-center">Đang tải...</div>
        </div>
      </LayoutLandingpage>
    );
  }
    
  return (
    <LayoutLandingpage>
      <div className="bg-gray-100 h-[5.2rem]">
        <div className="container_base ">
          <div className="flex items-center h-[5.2rem]">
            <h1 className="text-[1.6rem] uppercase">Danh sách phòng của tôi</h1>
          </div>
        </div>
      </div>
      <div style={{marginTop: "24px"}}>
        <div className="container_base ">
            <Link to={"/create-exhibition"} className="createButton">
              Tạo phòng mới 
            </Link>
        </div>
      </div>
      <ExhibitionBox
        exhibitions = {myExhibitions} mode="profile"
      />
    </LayoutLandingpage>
  );
}

export default Profile;
