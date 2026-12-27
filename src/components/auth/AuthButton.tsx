
interface AuthButtonProps {
  text: string;
  disabled?: boolean;
}

const AuthButton = ({ text, disabled = false }: AuthButtonProps) => {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="group w-full rounded-xl bg-[#082D50] px-6 py-4 font-bold tracking-wide text-white shadow-lg shadow-[#082D50]/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0D416D] hover:shadow-xl hover:shadow-[#082D50]/25 active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      {text}
    </button>
  );
};

export default AuthButton;
