import { useState, useEffect } from "react";
import LayoutLandingpage from "./LayoutLandingpage";
import { getRoomTemplateByUserId } from "@/api/roomTemplateApi";
import TemplateBox from "./templateBox"
import CreateRoomTemplateButton from "@/apps/client-web/component/CreateRoomTemplateButton";
import { getUserRole } from "@/api/authApi";

function Profile() {
  const [myTemplates, setMyTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userRole = getUserRole();
    if (userRole == "admin" || userRole == "Designer") {

    } else{
      alert("Bạn không có quyền truy cập trang này.");
      window.location.href = "/";
      return;
    }
    const fetchData = async () => {
      try {
        const data = await getRoomTemplateByUserId();
        console.log(data);
        const exhibitionsList = data;
        setMyTemplates(exhibitionsList);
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
              <h1 className="text-[1.6rem] uppercase">Danh sách Template của tôi</h1>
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
            <h1 className="text-[1.6rem] uppercase">Danh sách Template của tôi</h1>
          </div>
        </div>
      </div>
      <div className="container_base" style={{marginTop: "24px", fontSize: "16px"}}>
        <CreateRoomTemplateButton/>
        </div>
      <TemplateBox
        exhibitions = {myTemplates} mode="profile"
      />
    </LayoutLandingpage>
  );
}

export default Profile;
