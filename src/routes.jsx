import { createBrowserRouter } from "react-router-dom";

import ClientLayout from "./apps/client-web";
import HomeClient from "./apps/client-web/pages/Home";

import AdminLayout from "./apps/admin-web";
import HomeAdmin from "./apps/admin-web/pages/Home";

import EditorLayout from "./apps/editor";
import HomeEditor from "./apps/editor/App";
import LandingPage from "./apps/client-web/pages/Landingpage";
import ListExhibition from "./apps/client-web/pages/Landingpage/components/listExhibition";
import About from "./apps/client-web/pages/Landingpage/components/about";
import News from "./apps/client-web/pages/Landingpage/components/news";
import NewsDetail from "./apps/client-web/pages/Landingpage/components/news-detail";
import Contact from "./apps/client-web/pages/Landingpage/components/contact";
import Guide from "./apps/client-web/pages/Landingpage/components/guide";
import CreateExhibition from "./apps/client-web/pages/Landingpage/components/create-exhibition";
import CreateTemplate from "./apps/client-web/pages/Landingpage/components/create-template";
import MyExhibition from "./apps/client-web/pages/Landingpage/components/profile";
import MyImage from "./apps/client-web/pages/Landingpage/components/listImage";

// import CreateTemplate from "./apps/client-web/pages/Landingpage/components/create-template";

export const router = createBrowserRouter([
  {
    element: <ClientLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: "/list-exhibition", element: <ListExhibition /> },
      { path: "/about", element: <About /> },
      { path: "/news-events", element: <News /> },
      { path: "/news-events/:slug", element: <NewsDetail /> },
      { path: "/contact", element: <Contact /> },
      { path: "/guide-usage", element: <Guide /> },
      { path: "/create-exhibition", element: <CreateExhibition /> },
      { path: "/my-exhibition", element: <MyExhibition /> },
      { path: "/my-image", element: <MyImage /> },
      { path: "/create-template", element: <CreateTemplate /> },
    ],
  },
  {
    path: "/admin",
    element: <AdminLayout />,
    children: [{ path: "home-admin", element: <HomeAdmin /> }],
  },
  {
    path: "/exhibition-edit/:slug",
    element: <EditorLayout />,
    children: [{ index: true, element: <HomeEditor /> }],
  },
  {
    path: "/exhibition/:slug",
    element: <EditorLayout />,
    children: [{ index: true, element: <HomeEditor /> }],
  },

  {
    path: "/template-edit/:slug",
    element: <EditorLayout />,
    children: [{ index: true, element: <HomeEditor /> }],
  },
  {
    path: "/template/:slug",
    element: <EditorLayout />,
    children: [{ index: true, element: <HomeEditor /> }],
  },
]);
