import Footer from './components/Footer'
import Header from './components/Header'
import NewsSection from './components/news/NewsSection'
import WeatherSection from './components/weather/WeatherSection'
import { useTheme } from './hooks/useTheme'
import { getApiKeyStatus } from './services/apiConfig'

export default function App() {
  const { isDark, toggleTheme } = useTheme()
  const apiStatus = getApiKeyStatus()

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#14171A] dark:bg-[#0E1116] dark:text-[#F0F6FC] transition-colors duration-200">
      <Header
        isDark={isDark}
        onToggleTheme={toggleTheme}
        apiStatus={apiStatus}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
          <WeatherSection />

          <NewsSection />
        </div>
      </main>

      <Footer />
    </div>
  )
}
