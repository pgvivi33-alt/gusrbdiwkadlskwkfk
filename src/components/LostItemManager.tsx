import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../firebase';
import { useFirebaseAuth } from '../contexts/FirebaseContext';
import { handleFirestoreError, OperationType } from '../firestoreErrors';
import { LOST_ITEM_CONSTRAINTS, type LostItem, type LostItemStatus } from '../types/lostItem';

type FilterTab = '전체' | LostItemStatus;

const CATEGORY_SUGGESTIONS = [
  '전자기기',
  '지갑/카드',
  '의류/잡화',
  '열쇠/소지품',
  '서류/도서',
  '기타',
];

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  return Date.now();
}

function formatDateTime(ms: number): string {
  const date = new Date(ms);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function LostItemManager({
  onSummaryChange,
}: {
  onSummaryChange?: (summary: { total: number; stored: number; returned: number }) => void;
}) {
  const { user, authReady, signInWithGoogle, signingIn, authError } = useFirebaseAuth();

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('');
  const [foundLocation, setFoundLocation] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [items, setItems] = useState<LostItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [filterTab, setFilterTab] = useState<FilterTab>('전체');
  const [searchQuery, setSearchQuery] = useState('');

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setItems([]);
      setLoadingItems(false);
      return;
    }

    setLoadingItems(true);
    const collectionPath = 'lostItems';
    const q = query(
      collection(db, collectionPath),
      where('ownerId', '==', uid),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const nextItems: LostItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            itemName: String(data.itemName ?? ''),
            category: String(data.category ?? ''),
            foundLocation: String(data.foundLocation ?? ''),
            status: data.status === '반환 완료' ? '반환 완료' : '보관중',
            ownerId: String(data.ownerId ?? ''),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        nextItems.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setItems(nextItems);
        setLoadingItems(false);
      },
      (error) => {
        setLoadingItems(false);
        handleFirestoreError(error, OperationType.LIST, collectionPath);
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  useEffect(() => {
    if (!onSummaryChange) return;
    const stored = items.filter((item) => item.status === '보관중').length;
    const returned = items.filter((item) => item.status === '반환 완료').length;
    onSummaryChange({
      total: items.length,
      stored,
      returned,
    });
  }, [items, onSummaryChange]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterTab !== '전체' && item.status !== filterTab) {
        return false;
      }
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.foundLocation.toLowerCase().includes(q)
      );
    });
  }, [items, filterTab, searchQuery]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError('분실물을 Firestore에 저장하려면 먼저 Google 계정으로 로그인해 주세요.');
      return;
    }

    const trimmedName = itemName.trim();
    const trimmedCategory = category.trim();
    const trimmedLocation = foundLocation.trim();

    if (!trimmedName || !trimmedCategory || !trimmedLocation) {
      setFormError('물품명, 분류, 발견 장소를 모두 입력해 주세요.');
      return;
    }

    if (trimmedName.length > LOST_ITEM_CONSTRAINTS.itemName.maxLength) {
      setFormError(`물품명은 ${LOST_ITEM_CONSTRAINTS.itemName.maxLength}자 이하로 입력해 주세요.`);
      return;
    }
    if (trimmedCategory.length > LOST_ITEM_CONSTRAINTS.category.maxLength) {
      setFormError(`분류는 ${LOST_ITEM_CONSTRAINTS.category.maxLength}자 이하로 입력해 주세요.`);
      return;
    }
    if (trimmedLocation.length > LOST_ITEM_CONSTRAINTS.foundLocation.maxLength) {
      setFormError(`발견 장소는 ${LOST_ITEM_CONSTRAINTS.foundLocation.maxLength}자 이하로 입력해 주세요.`);
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'lostItems'), {
        itemName: trimmedName,
        category: trimmedCategory,
        foundLocation: trimmedLocation,
        status: '보관중',
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setItemName('');
      setCategory('');
      setFoundLocation('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'lostItems');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkReturned = async (item: LostItem) => {
    if (!user || item.status !== '보관중') return;
    setUpdatingId(item.id);
    const docPath = `lostItems/${item.id}`;
    try {
      await updateDoc(doc(db, 'lostItems', item.id), {
        status: '반환 완료',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (item: LostItem) => {
    if (!user) return;
    setDeletingId(item.id);
    const docPath = `lostItems/${item.id}`;
    try {
      await deleteDoc(doc(db, 'lostItems', item.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 분실물 등록 섹션 */}
      <section
        id="register"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">분실물 등록</h2>
            <p className="mt-1 text-sm text-slate-600">
              물품명, 분류, 발견 장소를 입력하면 상태가 ‘보관중’으로 Firestore에 저장됩니다.
            </p>
          </div>
          {!user && authReady && (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? '로그인 중...' : 'Google 로그인'}
            </button>
          )}
        </div>

        {authError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            인증 오류: {authError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label htmlFor="item-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              물품명
            </label>
            <input
              id="item-name"
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              maxLength={LOST_ITEM_CONSTRAINTS.itemName.maxLength}
              placeholder="예: 검정색 가죽 지갑"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="item-category" className="block text-sm font-medium text-slate-700 mb-1.5">
              분류
            </label>
            <input
              id="item-category"
              type="text"
              list="lost-category-list"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              maxLength={LOST_ITEM_CONSTRAINTS.category.maxLength}
              placeholder="예: 지갑/카드"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
            <datalist id="lost-category-list">
              {CATEGORY_SUGGESTIONS.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="found-location" className="block text-sm font-medium text-slate-700 mb-1.5">
              발견 장소
            </label>
            <input
              id="found-location"
              type="text"
              value={foundLocation}
              onChange={(e) => setFoundLocation(e.target.value)}
              maxLength={LOST_ITEM_CONSTRAINTS.foundLocation.maxLength}
              placeholder="예: 본관 1층 로비"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? '저장 중' : '등록하기'}</span>
            </button>
          </div>
        </form>

        {formError && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {formError}
          </p>
        )}
      </section>

      {/* 분실물 목록 섹션 */}
      <section
        id="list"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="p-6 pb-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-slate-900">분실물 목록</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['전체', '보관중', '반환 완료'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterTab === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="물품명·분류·장소 검색"
              aria-label="분실물 검색"
              className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>
        </div>

        {!authReady || loadingItems ? (
          <div className="p-6 space-y-3" aria-label="목록 불러오는 중">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="h-11 bg-slate-100 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : !user ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              Firestore 연동을 위해 로그인이 필요합니다
            </p>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              Google 계정으로 로그인하면 등록한 분실물 목록이 실시간으로 Firestore에 저장·동기화됩니다.
            </p>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {signingIn ? '로그인 중...' : 'Google 계정으로 시작하기'}
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              {items.length === 0
                ? '등록된 분실물이 없습니다'
                : '조건에 일치하는 분실물이 없습니다'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {items.length === 0
                ? '위 입력칸에 물품명, 분류, 발견 장소를 작성하고 [등록하기]를 눌러 첫 분실물을 등록해 보세요.'
                : '검색어나 상태 필터를 변경해 보세요.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">물품명</th>
                  <th className="py-3 px-4">분류</th>
                  <th className="py-3 px-4">발견 장소</th>
                  <th className="py-3 px-4">등록 일시</th>
                  <th className="py-3 px-4">상태</th>
                  <th className="py-3 px-6 text-right">처리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item) => {
                  const isStored = item.status === '보관중';
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-6 font-medium text-slate-900">
                        {item.itemName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {item.foundLocation}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 font-mono-tabular text-xs whitespace-nowrap">
                        {formatDateTime(item.createdAtMs)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            isStored ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isStored ? (
                            <button
                              type="button"
                              onClick={() => handleMarkReturned(item)}
                              disabled={updatingId === item.id}
                              className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {updatingId === item.id ? '변경 중...' : '반환 완료'}
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                              <Check className="w-3.5 h-3.5 text-slate-400" />
                              처리 완료
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            disabled={deletingId === item.id}
                            aria-label={`${item.itemName} 삭제`}
                            title="목록에서 삭제"
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
