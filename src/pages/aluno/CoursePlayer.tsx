import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { moduleService, lessonService, lessonProgressService, documentService } from "@/services";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Lesson, Module, CourseDocument } from "@/types/index";
import VideoPlayer from "@/components/VideoPlayer";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, Award, ChevronRight, FileText, ClipboardCheck, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AcademicWorkSubmission } from "@/components/aluno/AcademicWorkSubmission";
import { AcademicWorksList } from "@/components/aluno/AcademicWorksList";

// Interfaces para anexos e quizzes
interface LessonAttachment {
  id: string;
  lessonId: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  uploadedAt?: string;
}

interface QuizData {
  title: string;
  description?: string;
  timeLimit?: number;
  passingScore: number;
  questions: QuizQuestion[];
}

interface QuizQuestion {
  id: string;
  type: 'multiple_choice' | 'true_false' | 'short_answer';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  points: number;
}

interface ExtendedLesson extends Lesson {
  attachments?: LessonAttachment[];
}

interface ExtendedModule extends Module {
  hasQuiz?: boolean;
  quizData?: QuizData;
}

// Interface para o estado do curso
interface CourseState {
  modules: ExtendedModule[];
  selectedModule: ExtendedModule | null;
  selectedLesson: ExtendedLesson | null;
  courseName: string;
  courseDocuments: CourseDocument[];
  progress: number;
  userId: string | null;
  classId: string | null;
  isEligibleForCertificate: boolean;
  certificateId: string | null;
  loading: boolean;
  error: string | null;
}

const CoursePlayer = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  // Estado consolidado
  const [state, setState] = useState<CourseState>({
    modules: [],
    selectedModule: null,
    selectedLesson: null,
    courseName: '',
    courseDocuments: [],
    progress: 0,
    userId: null,
    classId: null,
    isEligibleForCertificate: false,
    certificateId: null,
    loading: true,
    error: null
  });

  // Estados específicos para UI
  const [showCongratulations, setShowCongratulations] = useState(false);
  const [showDocumentForm, setShowDocumentForm] = useState(false);
  const [refreshDocuments, setRefreshDocuments] = useState(0);

  // Função para atualizar o estado de forma imutável
  const updateState = useCallback((updates: Partial<CourseState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Função principal de carregamento do curso
  const loadCourseData = useCallback(async () => {
    if (!id) {
      updateState({ error: 'ID do curso não fornecido', loading: false });
      return;
    }

    console.log('📚 Iniciando carregamento do curso:', id);
    updateState({ loading: true, error: null });

    try {
      // 1. Primeiro, obter usuário autenticado
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        updateState({ 
          error: 'Você precisa estar logado para acessar este curso', 
          loading: false 
        });
        return;
      }

      console.log('👤 Usuário autenticado:', user.id);
      updateState({ userId: user.id });

      // 2. Buscar informações básicas do curso em paralelo
      const [courseResponse, classesResponse] = await Promise.all([
        supabase.from('courses').select('id, title').eq('id', id).single(),
        supabase.from('classes').select('id').eq('course_id', id)
      ]);

      // Verificar se o curso existe
      if (courseResponse.error || !courseResponse.data) {
        updateState({ error: 'Curso não encontrado', loading: false });
        return;
      }

      console.log('📖 Curso encontrado:', courseResponse.data.title);
      const courseName = courseResponse.data.title;
      updateState({ courseName });

      // 3. Verificar matrícula em turmas (se houver)
      let userClassId: string | null = null;
      if (!classesResponse.error && classesResponse.data && classesResponse.data.length > 0) {
        const classIds = classesResponse.data.map(c => c.id);
        console.log('🎯 Verificando matrícula em', classIds.length, 'turmas...');
        
        const { data: enrollment, error: enrollmentError } = await supabase
          .from('enrollments')
          .select('class_id')
          .eq('user_id', user.id)
          .in('class_id', classIds)
          .maybeSingle();

        if (!enrollmentError && enrollment) {
          userClassId = enrollment.class_id;
          console.log('✅ Usuário matriculado na turma:', userClassId);
        } else {
          console.log('⚠️ Usuário não está matriculado em nenhuma turma');
        }
      }

      updateState({ classId: userClassId });

      // 4. Carregar dados do curso em paralelo
      const [modulesData, documentsData] = await Promise.all([
        loadModulesWithRetry(id, user.id),
        loadDocuments(id)
      ]);

      // 5. Processar módulos com quizzes e anexos
      const processedModules = await processModulesData(modulesData, user.id);
      
      // 6. Calcular progresso
      const { totalLessons, completedLessonsCount } = countLessons(processedModules);
      const calculatedProgress = totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0;

      // 7. Selecionar primeira aula disponível
      const { firstModule, firstLesson } = selectFirstAvailableLesson(processedModules);

      // 8. Verificar certificado se necessário
      let isEligible = false;
      let certId = null;
      if (calculatedProgress === 100) {
        const certData = await checkCertificate(user.id, id);
        isEligible = certData.isEligible;
        certId = certData.certificateId;
      }

      // Atualizar estado final
      updateState({
        modules: processedModules,
        selectedModule: firstModule,
        selectedLesson: firstLesson,
        courseDocuments: documentsData,
        progress: calculatedProgress,
        isEligibleForCertificate: isEligible,
        certificateId: certId,
        loading: false
      });

      console.log('🎉 Carregamento do curso concluído com sucesso');

    } catch (error) {
      console.error('❌ Erro no carregamento do curso:', error);
      updateState({ 
        error: 'Erro ao carregar o curso. Tente novamente mais tarde.',
        loading: false 
      });
    }
  }, [id, updateState]);

  // Função para carregar módulos com retry
  const loadModulesWithRetry = async (courseId: string, userId: string, maxRetries = 3) => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`📚 Tentativa ${attempt} de carregar módulos...`);
        const modules = await moduleService.getModulesByCourseId(courseId, userId);
        
        if (modules && modules.length > 0) {
          console.log(`✅ ${modules.length} módulos carregados na tentativa ${attempt}`);
          return modules;
        }
        
        if (attempt < maxRetries) {
          console.log(`⏳ Aguardando 500ms antes da próxima tentativa...`);
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } catch (error) {
        console.error(`❌ Erro na tentativa ${attempt}:`, error);
        if (attempt === maxRetries) throw error;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
    return [];
  };

  // Função para carregar documentos
  const loadDocuments = async (courseId: string) => {
    try {
      console.log('📄 Carregando documentos do curso...');
      const docs = await documentService.getDocumentsByCourse(courseId);
      console.log(`✅ ${docs.length} documentos carregados`);
      return docs;
    } catch (error) {
      console.error('⚠️ Erro ao carregar documentos:', error);
      return [];
    }
  };

  // Função para processar módulos com quizzes e anexos
  const processModulesData = async (modules: Module[], userId: string): Promise<ExtendedModule[]> => {
    if (!modules || modules.length === 0) return [];

    console.log('🔄 Processando módulos com quizzes e anexos...');
    
    return await Promise.all(modules.map(async (module) => {
      try {
        // Buscar dados de quiz e anexos em paralelo
        const [quizResponse, lessonsData] = await Promise.all([
          supabase.from('modules').select('has_quiz, quiz_data').eq('id', module.id).single(),
          Promise.all((module.lessons || []).map(async (lesson) => {
            try {
              const { data: attachments } = await supabase
                .from('lesson_attachments')
                .select('*')
                .eq('lesson_id', lesson.id);
              
              // Buscar progresso da aula
              const { data: progress } = await supabase
                .from('lesson_progress')
                .select('completed')
                .eq('user_id', userId)
                .eq('lesson_id', lesson.id)
                .single();

              return {
                ...lesson,
                isCompleted: progress?.completed || false,
                attachments: attachments ? attachments.map(att => ({
                  id: att.id,
                  lessonId: att.lesson_id,
                  fileName: att.file_name,
                  fileUrl: att.file_url,
                  fileType: att.file_type,
                  fileSize: att.file_size || 0,
                  uploadedAt: att.created_at
                })) : []
              };
            } catch (error) {
              console.error(`⚠️ Erro ao processar aula ${lesson.id}:`, error);
              return { ...lesson, isCompleted: false, attachments: [] };
            }
          }))
        ]);

        return {
          ...module,
          hasQuiz: quizResponse.data?.has_quiz || false,
          quizData: quizResponse.data?.quiz_data ? JSON.parse(quizResponse.data.quiz_data) : undefined,
          lessons: lessonsData
        };
      } catch (error) {
        console.error(`⚠️ Erro ao processar módulo ${module.id}:`, error);
        return { ...module, hasQuiz: false, lessons: module.lessons || [] };
      }
    }));
  };

  // Função para contar aulas
  const countLessons = (modules: ExtendedModule[]) => {
    let totalLessons = 0;
    let completedLessonsCount = 0;

    modules.forEach(module => {
      if (module.lessons) {
        totalLessons += module.lessons.length;
        completedLessonsCount += module.lessons.filter(lesson => lesson.isCompleted).length;
      }
    });

    return { totalLessons, completedLessonsCount };
  };

  // Função para selecionar primeira aula
  const selectFirstAvailableLesson = (modules: ExtendedModule[]) => {
    const firstModuleWithLessons = modules.find(m => m.lessons && m.lessons.length > 0);
    
    if (firstModuleWithLessons) {
      return {
        firstModule: firstModuleWithLessons,
        firstLesson: firstModuleWithLessons.lessons![0]
      };
    }
    
    return { firstModule: null, firstLesson: null };
  };

  // Função para verificar certificado
  const checkCertificate = async (userId: string, courseId: string) => {
    try {
      const { data, error } = await supabase
        .from('certificates')
        .select('id')
        .eq('user_id', userId)
        .eq('course_id', courseId)
        .limit(1);
      
      if (!error && data && data.length > 0) {
        return { isEligible: true, certificateId: data[0].id };
      }
      
      return { isEligible: true, certificateId: null };
    } catch (error) {
      console.error('⚠️ Erro ao verificar certificado:', error);
      return { isEligible: false, certificateId: null };
    }
  };

  // useEffect principal - carrega dados uma única vez
  useEffect(() => {
    loadCourseData();
  }, [loadCourseData]);

  // Função para selecionar uma aula
  const handleSelectLesson = (module: ExtendedModule, lesson: ExtendedLesson) => {
    console.log('📖 Selecionando aula:', lesson.title);
    updateState({
      selectedModule: module,
      selectedLesson: lesson
    });
  };

  // Função para marcar aula como concluída
  const handleMarkAsCompleted = async () => {
    if (!state.selectedLesson || !id || !state.userId) return;

    try {
      console.log(`✅ Marcando aula ${state.selectedLesson.id} como concluída...`);
      await lessonProgressService.markLessonAsCompleted(state.userId, state.selectedLesson.id);
      
      // Atualizar módulos localmente
      const updatedModules = state.modules.map(module => {
        if (module.id === state.selectedModule?.id) {
          return {
            ...module,
            lessons: module.lessons?.map(lesson => 
              lesson.id === state.selectedLesson!.id 
                ? { ...lesson, isCompleted: true } 
                : lesson
            )
          };
        }
        return module;
      });
      
      // Recalcular progresso
      const { totalLessons, completedLessonsCount } = countLessons(updatedModules);
      const newProgress = Math.round((completedLessonsCount / totalLessons) * 100);
      
      // Atualizar estado
      updateState({
        modules: updatedModules,
        progress: newProgress,
        selectedLesson: { ...state.selectedLesson, isCompleted: true }
      });

      // Atualizar progresso no banco
      await supabase
        .from('enrollments')
        .update({ progress: newProgress })
        .eq('user_id', state.userId)
        .eq('course_id', id);

      // Verificar se curso foi concluído
      if (newProgress === 100) {
        console.log('🎉 Curso 100% concluído!');
        const certData = await checkCertificate(state.userId, id);
        updateState({
          isEligibleForCertificate: certData.isEligible,
          certificateId: certData.certificateId
        });
        setTimeout(() => setShowCongratulations(true), 1000);
      }

      toast.success('Aula marcada como concluída!');
    } catch (error) {
      console.error('❌ Erro ao marcar aula como concluída:', error);
      toast.error('Erro ao marcar aula como concluída. Tente novamente.');
    }
  };

  // Navegação entre aulas
  const canGoToPreviousLesson = () => {
    if (!state.selectedModule || !state.selectedLesson || !state.selectedModule.lessons) return false;
    const currentIdx = state.selectedModule.lessons.findIndex(l => l.id === state.selectedLesson!.id);
    return currentIdx > 0;
  };

  const handlePreviousLesson = () => {
    if (!state.selectedModule || !state.selectedLesson || !state.selectedModule.lessons) return;
    const currentIdx = state.selectedModule.lessons.findIndex(l => l.id === state.selectedLesson!.id);
    if (currentIdx > 0) {
      updateState({ selectedLesson: state.selectedModule.lessons[currentIdx - 1] });
    }
  };

  const canGoToNextLesson = () => {
    if (!state.selectedModule || !state.selectedLesson || !state.selectedModule.lessons) return false;
    const currentIdx = state.selectedModule.lessons.findIndex(l => l.id === state.selectedLesson!.id);
    return currentIdx < state.selectedModule.lessons.length - 1;
  };

  const handleNextLesson = () => {
    if (!state.selectedModule || !state.selectedLesson || !state.selectedModule.lessons) return;
    const currentIdx = state.selectedModule.lessons.findIndex(l => l.id === state.selectedLesson!.id);
    if (currentIdx < state.selectedModule.lessons.length - 1) {
      updateState({ selectedLesson: state.selectedModule.lessons[currentIdx + 1] });
    }
  };

  // Função para gerar/acessar certificado
  const generateCertificate = async () => {
    if (!state.userId || !id) return null;
    
    try {
      // Verificar se já existe
      const { data: existingCert } = await supabase
        .from('certificates')
        .select('id')
        .eq('user_id', state.userId)
        .eq('course_id', id)
        .limit(1);
      
      if (existingCert && existingCert.length > 0) {
        return existingCert[0].id;
      }
      
      // Buscar dados para criar certificado
      const [userResponse, courseResponse] = await Promise.all([
        supabase.from('profiles').select('name').eq('id', state.userId).single(),
        supabase.from('courses').select('title, duration').eq('id', id).single()
      ]);
      
      if (userResponse.error || courseResponse.error) {
        toast.error('Erro ao gerar certificado');
        return null;
      }
      
      const userName = userResponse.data?.name || 'Aluno';
      const courseTitle = courseResponse.data?.title || 'Curso';
      let courseHours = 40;
      
      if (courseResponse.data?.duration) {
        const hoursMatch = courseResponse.data.duration.match(/(\d+)\s*h/i);
        if (hoursMatch && hoursMatch[1]) {
          courseHours = parseInt(hoursMatch[1], 10);
        }
      }
      
      // Criar certificado
      const { data: newCertificate, error: createError } = await supabase
        .from('certificates')
        .insert({
          user_id: state.userId,
          course_id: id,
          user_name: userName,
          course_name: courseTitle,
          course_hours: courseHours,
          issue_date: new Date().toISOString()
        })
        .select('id')
        .single();
      
      if (createError) {
        toast.error('Erro ao gerar certificado');
        return null;
      }
      
      if (newCertificate) {
        updateState({ certificateId: newCertificate.id });
        toast.success('Certificado gerado com sucesso!');
        return newCertificate.id;
      }
      
      return null;
    } catch (error) {
      console.error('❌ Erro ao gerar certificado:', error);
      toast.error('Erro ao gerar certificado');
      return null;
    }
  };

  const goToCertificate = async () => {
    let certId = state.certificateId;
    
    if (!certId && state.isEligibleForCertificate) {
      certId = await generateCertificate();
    }
    
    if (certId) {
      navigate(`/aluno/certificado/${certId}`);
    } else {
      toast.error('Não foi possível acessar o certificado');
    }
  };

  // Renderizar diálogo de congratulações
  const renderCongratulationsDialog = () => (
    <Dialog open={showCongratulations} onOpenChange={setShowCongratulations}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="h-6 w-6 text-yellow-500" />
            <span>Parabéns! Você concluiu o curso</span>
          </DialogTitle>
          <DialogDescription>
            Você completou todas as aulas de <strong>{state.courseName}</strong> e está 
            elegível para receber seu certificado de conclusão.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center py-4">
          <Award className="h-24 w-24 text-yellow-500 mb-4" />
          <p className="text-center mb-4">
            {state.certificateId 
              ? "Seu certificado já está disponível e você pode acessá-lo a qualquer momento."
              : "Estamos gerando seu certificado, isso pode levar alguns instantes."}
          </p>
        </div>
        <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:justify-between">
          <Button variant="outline" onClick={() => setShowCongratulations(false)}>
            Continuar explorando o curso
          </Button>
          <Button 
            onClick={goToCertificate} 
            className="gap-2"
            disabled={!state.isEligibleForCertificate}
          >
            <Award className="h-4 w-4" /> 
            Ver meu certificado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  // Loading state
  if (state.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-primary rounded-full border-t-transparent mx-auto"></div>
          <p className="mt-4 text-lg">Carregando curso...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (state.error) {
    return (
      <div className="container py-6">
        <div className="p-4 mb-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {state.error}
        </div>
      </div>
    );
  }

  return (
    <div className="container py-6">
      {renderCongratulationsDialog()}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Barra lateral com módulos e aulas */}
        <div className="md:col-span-1">
          <Card className="h-full max-h-[80vh] overflow-y-auto">
            <div className="p-4">
              <h2 className="text-xl font-bold mb-2">Módulos & Aulas</h2>
              
              {/* Progresso do curso */}
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium">Seu progresso</span>
                  <span className="text-sm font-medium">{state.progress}%</span>
                </div>
                <Progress value={state.progress} className="h-3" />
              </div>
              
              {/* Alerta quando curso está concluído */}
              {state.progress === 100 && (
                <Alert className="mb-6 bg-green-50 border-green-200 shadow-md">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                    <div>
                      <AlertTitle className="text-green-800 text-lg font-bold">Parabéns! Curso concluído!</AlertTitle>
                      <AlertDescription className="text-green-700">
                        <p className="my-1">Você completou todas as aulas deste curso. {state.courseName && <span>Seu progresso em <strong>{state.courseName}</strong> está 100% completo.</span>}</p>
                        
                        {state.isEligibleForCertificate ? (
                          <div className="mt-3 flex items-center gap-2">
                            <Award className="h-5 w-5 text-yellow-500" />
                            <span>Seu certificado está disponível!</span>
                            <Button 
                              variant="default" 
                              size="sm"
                              className="ml-2 bg-green-600 hover:bg-green-700 flex items-center gap-1"
                              onClick={goToCertificate}
                            >
                              <Award className="h-4 w-4" /> Ver meu certificado
                            </Button>
                          </div>
                        ) : (
                          <p className="mt-2 text-amber-600">
                            Seu certificado está sendo processado e estará disponível em breve.
                          </p>
                        )}
                      </AlertDescription>
                    </div>
                  </div>
                </Alert>
              )}
              
              {/* Lista de módulos e aulas */}
              <div className="space-y-4">
                {state.modules && state.modules.length > 0 ? (
                  state.modules.map((module) => (
                    <div key={module.id} className="border rounded-md overflow-hidden">
                      <div 
                        className={`p-3 font-medium cursor-pointer ${
                          state.selectedModule?.id === module.id 
                            ? 'bg-primary text-primary-foreground' 
                            : 'bg-muted hover:bg-muted/80'
                        }`}
                        onClick={() => updateState({ selectedModule: module })}
                      >
                        {module.title}
                      </div>
                    
                    {state.selectedModule?.id === module.id && (
                      <div className="p-2 bg-background">
                        {module.lessons && module.lessons.length > 0 ? (
                          <ul className="space-y-1">
                            {module.lessons.map((lesson) => (
                              <li 
                                key={lesson.id} 
                                className={`p-2 rounded-md cursor-pointer flex items-center justify-between ${
                                  state.selectedLesson?.id === lesson.id 
                                    ? 'bg-primary/10 font-medium' 
                                    : 'hover:bg-muted'
                                }`}
                                onClick={() => handleSelectLesson(module, lesson)}
                              >
                                <span>{lesson.title}</span>
                                {lesson.isCompleted && (
                                  <CheckCircle className="h-4 w-4 text-green-500 ml-2" />
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-muted-foreground p-2">Nenhuma aula disponível</p>
                        )}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center p-4">
                  <p className="text-muted-foreground">Nenhum módulo disponível</p>
                  <p className="text-sm text-muted-foreground mt-2">Verifique se você está matriculado neste curso</p>
                </div>
              )}
              </div>
            </div>
          </Card>
        </div>
        
        {/* Conteúdo da aula */}
        <div className="md:col-span-2">
          {/* Documentos do curso - sempre visível quando há documentos */}
          {state.courseDocuments.length > 0 && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-xl font-semibold mb-2">Documentos do Curso</h2>
                <div className="space-y-2">
                  {state.courseDocuments.map((doc) => (
                    <div key={doc.id} className="flex items-center p-2 border rounded hover:bg-muted">
                      <FileText className="h-5 w-5 mr-2 text-muted-foreground" />
                      <a
                        href={doc.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline flex-1"
                      >
                        {doc.documentName}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {state.selectedLesson ? (
            <div className="space-y-4">
              <Card>
                <div className="p-4">
                  <h1 className="text-2xl font-bold">{state.selectedLesson.title}</h1>
                  {state.selectedModule && <p className="text-muted-foreground">Módulo: {state.selectedModule.title}</p>}
                  
                  {state.selectedLesson.videoUrl ? (
                    <div className="mt-4">
                      <VideoPlayer url={state.selectedLesson.videoUrl} />
                    </div>
                  ) : (
                    <div className="mt-4 p-4 border rounded bg-muted">
                      <p>Esta aula não possui vídeo.</p>
                    </div>
                  )}
                  
                  {state.selectedLesson.content && (
                    <div className="mt-6 prose max-w-none">
                      <h2 className="text-xl font-semibold mb-2">Conteúdo da Aula</h2>
                      <div dangerouslySetInnerHTML={{ __html: state.selectedLesson.content }} />
                    </div>
                  )}
                  
                  {/* Anexos da aula */}
                  {state.selectedLesson.attachments && state.selectedLesson.attachments.length > 0 && (
                    <div className="mt-6">
                      <h2 className="text-xl font-semibold mb-2">Documentos</h2>
                      <div className="space-y-2">
                        {state.selectedLesson.attachments.map((attachment) => (
                          <div key={attachment.id} className="flex items-center p-2 border rounded hover:bg-muted">
                            <FileText className="h-5 w-5 mr-2" />
                            <a 
                              href={attachment.fileUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline flex-1"
                            >
                              {attachment.fileName}
                            </a>
                            <span className="text-xs text-muted-foreground">
                              {(attachment.fileSize / 1024).toFixed(2)} KB
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Quiz do módulo */}
                  {state.selectedModule?.hasQuiz && state.selectedModule?.quizData && (
                    <div className="mt-6 p-4 border rounded bg-muted">
                      <h2 className="text-xl font-semibold mb-2 flex items-center">
                        <ClipboardCheck className="h-5 w-5 mr-2" />
                        Quiz: {state.selectedModule.quizData.title || 'Avaliação do Módulo'}
                      </h2>
                      <p className="mb-4">{state.selectedModule.quizData.description || 'Teste seus conhecimentos neste módulo.'}</p>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm"><strong>Nota mínima:</strong> {state.selectedModule.quizData.passingScore}%</p>
                          {state.selectedModule.quizData.timeLimit && (
                            <p className="text-sm"><strong>Tempo:</strong> {state.selectedModule.quizData.timeLimit} minutos</p>
                          )}
                          <p className="text-sm"><strong>Questões:</strong> {state.selectedModule.quizData.questions?.length || 0}</p>
                        </div>
                        <Button 
                          onClick={() => navigate(`/aluno/curso/${id}/quiz/${state.selectedModule!.id}`)}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          Iniciar Quiz
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  {/* Navegação entre aulas */}
                  <div className="mt-6 flex justify-between items-center">
                    <Button 
                      variant="outline" 
                      onClick={handlePreviousLesson}
                      disabled={!canGoToPreviousLesson()}
                    >
                      Aula Anterior
                    </Button>
                    
                    <Button 
                      onClick={handleMarkAsCompleted}
                      className="bg-green-600 hover:bg-green-700 flex items-center gap-2"
                      disabled={state.selectedLesson.isCompleted}
                    >
                      {state.selectedLesson.isCompleted ? (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          Aula Concluída
                        </>
                      ) : (
                        <>Marcar como Concluída</>
                      )}
                    </Button>
                    
                    <Button 
                      variant="default" 
                      onClick={handleNextLesson}
                      disabled={!canGoToNextLesson()}
                      className="flex items-center gap-1"
                    >
                      Próxima Aula
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  {/* Seção de Documentos Acadêmicos - SEMPRE VISÍVEL quando há aula selecionada */}
                  <div className="mt-6 border-t pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold">Documentos Acadêmicos</h3>
                      <Button 
                        variant="outline"
                        onClick={() => setShowDocumentForm(!showDocumentForm)}
                        className="flex items-center gap-2"
                      >
                        <Upload className="h-4 w-4" />
                        {showDocumentForm ? 'Ocultar Formulário' : 'Enviar Documento'}
                      </Button>
                    </div>
                    
                    {/* Lista de documentos sempre visível */}
                    <div className="mb-4">
                      {state.classId && state.userId ? (
                        <AcademicWorksList 
                          classId={state.classId} 
                          userId={state.userId} 
                          key={refreshDocuments}
                        />
                      ) : (
                        <div className="text-center p-4 border rounded bg-muted">
                          <p className="text-muted-foreground">
                            {!state.userId ? 'Faça login para ver seus documentos' : 'Você não está matriculado em uma turma deste curso'}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    {/* Formulário de envio (condicional) */}
                    {showDocumentForm && state.classId && state.userId && (
                      <Card className="border-2 border-primary/20">
                        <div className="p-4">
                          <AcademicWorkSubmission 
                            classId={state.classId} 
                            userId={state.userId} 
                            onUploadSuccess={() => {
                              setRefreshDocuments(prev => prev + 1);
                              setShowDocumentForm(false);
                            }}
                          />
                        </div>
                      </Card>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          ) : (
            <Card>
              <div className="p-6 text-center">
                <h2 className="text-xl font-semibold mb-2">Nenhuma aula selecionada</h2>
                <p className="text-muted-foreground">
                  Selecione uma aula na barra lateral para começar a estudar.
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default CoursePlayer;