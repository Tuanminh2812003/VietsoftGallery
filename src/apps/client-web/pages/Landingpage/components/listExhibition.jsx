import { useState, useEffect } from "react";
import LayoutLandingpage from "./LayoutLandingpage";
import { getAllExhibitions } from "../../../../../api/exhibitionApi";
import ExhibitionBox from "./exhibitionBox";

function ListExhibition() {
  const [exhibitions, setExhibitions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getAllExhibitions();
        console.log(data);
        const exhibitionsList = data;
        setExhibitions(exhibitionsList);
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
              <h1 className="text-[1.6rem] uppercase">Triển lãm</h1>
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
                    <h1 className="text-[1.6rem] uppercase">Triển lãm</h1>
                </div>
                </div>
            </div>
      <ExhibitionBox
        exhibitions = {exhibitions}
      />
    </LayoutLandingpage>
  );
}

export default ListExhibition;
