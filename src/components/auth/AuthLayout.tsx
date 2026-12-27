
import { ReactNode } from "react";
import logo from "../../assets/images/okart-logo-transparent.png";
import originImage from "../../assets/images/atreyapuram-origin.jpg";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const AuthLayout = ({
  title,
  subtitle,
  children,
}: AuthLayoutProps) => {
  return (
    <main className="min-h-screen bg-[#F5F1E9] p-3 sm:p-4 lg:p-5">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] w-full max-w-[1500px] overflow-hidden rounded-[26px] bg-white shadow-[0_20px_70px_rgba(8,45,80,0.12)] sm:min-h-[calc(100vh-32px)] lg:min-h-[calc(100vh-40px)] lg:grid-cols-[52%_48%]">

        {/* ================================================= */}
        {/* LEFT PANEL - O-KART BRANDING */}
        {/* ================================================= */}

        <section className="relative flex flex-col overflow-hidden bg-[#082D50] px-6 py-7 text-white sm:px-10 sm:py-9 lg:px-12 lg:py-10 xl:px-16">

          {/* Logo */}
          <div className="relative z-10 flex items-center gap-3">
            <img
              src={logo}
              alt="O-Kart Origin Logo"
              className="h-20 w-20 rounded-2xl bg-white object-contain p-1.5 shadow-lg sm:h-24 sm:w-24"
            />

            <div>
              <h2 className="text-2xl font-extrabold tracking-wide text-white sm:text-3xl">
                O-KART
              </h2>

              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-orange-300 sm:text-xs">
                ORIGIN
              </p>
            </div>
          </div>

          {/* Brand Introduction */}
          <div className="relative z-10 mb-7 mt-9 sm:mt-12 lg:mt-14">

            <p className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-[#F9AD72] sm:text-sm">
              A Taste of Tradition
            </p>

            <h1 className="max-w-xl text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl xl:text-[58px]">
              Every Origin
              <span className="mt-2 block text-[#F47721]">
                Has a Story.
              </span>
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-7 text-blue-100 sm:text-base sm:leading-8">
              Every sweet carries a story of tradition, craftsmanship
              and love. Discover the authentic flavours of places
              that make every bite special.
            </p>
          </div>

          {/* Atreyapuram Origin Image */}
          <div className="relative z-10 mt-auto">

            <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-2 shadow-2xl">
              <img
                src={originImage}
                alt="Atreyapuram origin and traditional Pootharekulu"
                className="h-56 w-full rounded-xl object-cover transition-transform duration-500 hover:scale-[1.02] sm:h-64 lg:h-[300px] xl:h-[330px]"
              />
            </div>

            {/* Image Caption */}
            <div className="mt-5 flex items-center gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F47721]/15 text-xl">
                ✦
              </div>

              <div>
                <p className="text-sm font-semibold text-white sm:text-base">
                  Rooted in Atreyapuram
                </p>

                <p className="mt-1 text-xs text-blue-200 sm:text-sm">
                  Andhra Pradesh, India
                </p>
              </div>
            </div>
          </div>

          {/* Brand Tagline */}
          <div className="relative z-10 mt-8 border-t border-white/15 pt-5">
            <p className="text-xs font-medium tracking-wide text-blue-200 sm:text-sm">
              From Their Origin,
              <span className="font-semibold text-orange-300">
                {" "}To Your Doorstep.
              </span>
            </p>
          </div>
        </section>

        {/* ================================================= */}
        {/* RIGHT PANEL - LOGIN / REGISTER FORM */}
        {/* ================================================= */}

        <section className="relative flex min-h-[620px] items-center justify-center overflow-y-auto bg-gradient-to-br from-[#F8EBDD] via-[#FFF5E9] to-[#F3EDE5] px-6 py-12 sm:px-10 lg:px-12 xl:px-16">

          {/* Login Content - No Floating Card */}
          <div className="my-auto w-full max-w-[470px]">

            {/* Welcome Label */}
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#F47721]/20 bg-[#FFF0DF] px-4 py-2">

              <span className="h-2 w-2 rounded-full bg-[#F47721]" />

              <span className="text-[11px] font-bold tracking-[0.12em] text-[#B85B1D] sm:text-xs">
                WELCOME TO O-KART ORIGIN
              </span>
            </div>

            {/* Heading */}
            <div className="mb-9">

              <h2 className="text-4xl font-extrabold tracking-tight text-[#082D50] sm:text-5xl">
                {title}
              </h2>

              <p className="mt-4 max-w-md text-sm leading-7 text-slate-600 sm:text-base">
                {subtitle}
              </p>

              <div className="mt-6 h-1 w-20 rounded-full bg-gradient-to-r from-[#F47721] to-[#FDBA74]" />
            </div>

            {/* Existing Form Content */}
            <div className="w-full">
              {children}
            </div>

            {/* Bottom Brand Message */}
            <div className="mt-10 border-t border-[#082D50]/10 pt-6">

              <p className="text-center text-xs leading-6 text-slate-500 sm:text-sm">
                Bringing authentic regional treasures closer to you.
              </p>

              <p className="mt-2 text-center text-xs font-bold tracking-[0.16em] text-[#082D50]">
                O-KART ORIGIN
                <span className="mx-2 text-[#F47721]">•</span>
                MADE WITH LOVE
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default AuthLayout;
