import React from "react";
import LayoutLandingpage from "./LayoutLandingpage";
import { useParams, useNavigate } from "react-router-dom";
import { getNewsDetail, getAllNews } from "@/api/newsApi";
import { useState, useEffect } from "react";

function NewsDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [news, setNews] = useState(null);
  const [latestNews, setLatestNews] = useState([]);
  const [loading, setLoading] = useState(true);

  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [newsData, latestData] = await Promise.all([
          getNewsDetail(slug),
          getAllNews(1, 6),
        ]);
        setNews(newsData);
        setLatestNews(latestData.results || []);
      } catch (err) {
        console.error("Lỗi khi tải tin tức:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [slug]);

  return (
    <LayoutLandingpage>
      {loading ? (
        <div className="text-center py-8">Đang tải...</div>
      ) : (
        <div className="bg-white pb-16">
          <div className="container_base px-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Nội dung bài viết - Bên trái */}
              <div className="lg:col-span-2">
                <h2 className="text-[18px] py-[15px] mb-4 bg-[#f5f5f5] px-4">
                  {news?.title}
                </h2>
                <div className="flex flex-wrap gap-4 text-[14px] text-gray-600 mb-4">
                  <p>{formatDate(news?.published_at)}</p>
                  <p>{news?.view_count} Lượt xem</p>
                  <p>{news?.comment_count} Lượt bình luận</p>
                  <p>{news?.like_count} Lượt thích</p>
                </div>
                <div className="prose max-w-none">
                  <div
                    dangerouslySetInnerHTML={{ __html: news?.content_html }}
                  />
                </div>
              </div>

              {/* Tin tức mới nhất - Bên phải */}
              <div className="lg:col-span-1">
                <div className="bg-[#f5f5f5] p-4">
                  <h3 className="text-[18px] font-semibold mb-4 pb-2 border-b border-gray-300">
                    Tin tức mới nhất
                  </h3>
                  <div className="space-y-4">
                    {latestNews.map((item) => (
                      <div
                        key={item.id}
                        className="flex gap-3 cursor-pointer hover:bg-gray-100 p-2 rounded transition-colors"
                        onClick={() => navigate(`/news-events/${item.slug}`)}
                      >
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="w-[80px] h-[60px] object-cover rounded flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-[14px] font-medium line-clamp-2 hover:text-blue-600">
                            {item.title}
                          </h4>
                          <p className="text-[12px] text-gray-500 mt-1">
                            {formatDate(item.published_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </LayoutLandingpage>
  );
}

export default NewsDetail;
