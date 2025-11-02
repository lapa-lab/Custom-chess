import React from 'react';

interface RulesModalProps {
  onClose: () => void;
}

const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-[#312e2b] text-white rounded-xl shadow-2xl p-6 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto border-2 border-[#5a4a3a]"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside the modal
      >
        <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center text-[#f0d9b5]">Особые Правила Игры</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold mb-2 text-[#e0dcd7]">Стены Ладей</h3>
            <p className="text-gray-300 leading-relaxed">
              Если две ладьи одного цвета находятся на одной и той же горизонтали или вертикали, все пустые клетки между ними становятся непроходимой "стеной". Фигуры не могут перемещаться через эту стену, но могут брать фигуры противника, стоящие на ней.
            </p>
          </div>
          
          <div>
            <h3 className="text-xl font-semibold mb-2 text-[#e0dcd7]">Взятие и Трансформация</h3>
            <p className="text-gray-300 leading-relaxed">
              Когда фигура (кроме короля или пешки) берет фигуру противника, взятая фигура не убирается с доски. Вместо этого она превращается в пешку своего цвета и "выталкивается" на одну клетку дальше в направлении атаки. Если на этой клетке стоит другая фигура, она также сдвигается, что может вызвать цепную реакцию. Фигура, вытолкнутая за пределы доски, исчезает. При взятии пешки, она удаляется с доски как в обычных шахматах.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-2 text-[#e0dcd7]">Пешка-Камикадзе</h3>
            <p className="text-gray-300 leading-relaxed">
              Пешка получает особую способность, если выполняются два условия:
            </p>
            <ul className="list-disc list-inside ml-4 mt-2 text-gray-300 space-y-1">
              <li>Пешка стоит рядом со своим слоном (по горизонтали, вертикали или диагонали).</li>
              <li>Пешка и этот слон находятся на клетках одного цвета (обе на светлых или обе на темных).</li>
            </ul>
            <p className="text-gray-300 leading-relaxed mt-2">
              Такая "усиленная" пешка получает одноразовую возможность двигаться как слон на любое расстояние по диагонали. После выполнения этого хода пешка исчезает с доски, даже если она никого не взяла. Если она берет фигуру противника, обе фигуры убираются с доски.
            </p>
          </div>
        </div>

        <div className="mt-8 text-center">
          <button 
            onClick={onClose}
            className="py-2 px-8 text-lg font-bold text-[#312e2b] bg-gradient-to-br from-gray-200 to-white rounded-xl cursor-pointer shadow-lg transition-all ease-in-out duration-200 hover:shadow-2xl hover:from-white hover:to-gray-200 active:translate-y-px"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

export default RulesModal;
