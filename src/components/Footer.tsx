export const Footer = () => {
  return (
    <div className="p-4 text-center">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        © {new Date().getFullYear()} Sign Language Translator. All rights reserved.
      </p>
    </div>
  );
};