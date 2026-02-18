import { useState, useEffect } from "react";
import LayoutLandingpage from "./LayoutLandingpage";
import { getAllRoomTemplates } from "../../../../../api/roomTemplateApi";
import TemplateBox from "./templateBox";
import CreateExhibitionButton from "@/apps/client-web/component/CreateExhibitionButton";

function CreateExhibition() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getAllRoomTemplates();
        console.log(data);
        const exhibitionsList = data;
        setTemplates(exhibitionsList);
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
              <h1 className="text-[1.6rem] uppercase">Tạo triển lãm</h1>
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
            <h1 className="text-[1.6rem] uppercase">Tạo triển lãm</h1>
          </div>
        </div>
      </div>
      <div className="container_base" style={{marginTop: "24px", fontSize: "16px"}}>
        <CreateExhibitionButton/>
      </div>
      <TemplateBox
        exhibitions = {templates}
      />
    </LayoutLandingpage>
  );
}

export default CreateExhibition;
