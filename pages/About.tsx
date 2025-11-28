
import React, { useEffect, useState } from 'react';
import { DetailBlock } from '../types';
import { getAboutPageContent } from '../services/storage';

export const About: React.FC = () => {
  const [blocks, setBlocks] = useState<DetailBlock[]>([]);

  useEffect(() => {
    setBlocks(getAboutPageContent());
  }, []);

  return (
    <div className="bg-white min-h-screen">
      <div className="relative bg-indigo-900 py-24 sm:py-32">
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=2850&q=80&blend=111827&sat=-100&blend-mode=multiply"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:mx-0">
            <h2 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">About Us</h2>
            <p className="mt-6 text-lg leading-8 text-gray-300">
              Get to know the story, the mission, and the passion behind our brand.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-16 lg:px-8">
        {blocks.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 italic">Content coming soon...</p>
          </div>
        ) : (
          <div className="space-y-12">
            {blocks.map((block) => (
              <div key={block.id}>
                {block.type === 'text' ? (
                  <div 
                    className="prose prose-indigo prose-lg text-gray-600 max-w-none"
                    dangerouslySetInnerHTML={{ __html: block.content }}
                  />
                ) : (
                  <div className="rounded-xl overflow-hidden shadow-lg">
                    <img 
                      src={block.content} 
                      alt="About section visual" 
                      className="w-full h-auto object-cover" 
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
